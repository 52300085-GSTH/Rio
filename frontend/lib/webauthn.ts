/**
 * WebAuthn Helper Functions
 * Handles browser-side WebAuthn operations for passkey authentication
 */

// 1. Kiểm tra hỗ trợ WebAuthn
export const isWebAuthnSupported = (): boolean => {
  if (typeof window === 'undefined') return false;
  return (
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator.credentials !== 'undefined'
  );
};

// 2. Kiểm tra thiết bị xác thực (FaceID, TouchID...)
export const isPlatformAuthenticatorAvailable = async (): Promise<boolean> => {
  if (!isWebAuthnSupported()) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch (error) {
    console.error('Error checking platform authenticator:', error);
    return false;
  }
};

/**
 * Convert base64url string to Uint8Array (Sửa lỗi padding và ký tự đặc biệt)
 */
export const base64urlToUint8Array = (base64url: string): Uint8Array => {
  const padding = '='.repeat((4 - (base64url.length % 4)) % 4);
  const base64 = (base64url + padding).replace(/-/g, '+').replace(/_/g, '/');
  
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
};

/**
 * Convert Uint8Array to base64url string
 */
export const uint8ArrayToBase64url = (buffer: Uint8Array): string => {
  const base64 = window.btoa(String.fromCharCode(...buffer));
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
};

/**
 * Start passkey registration
 */
export const startPasskeyRegistration = async (options: any): Promise<any> => {
  if (!isWebAuthnSupported()) {
    throw new Error('WebAuthn không được hỗ trợ trên trình duyệt này');
  }

  // Chuyển đổi các chuỗi base64url sang ArrayBuffer chính xác cho trình duyệt
  const publicKeyCredentialCreationOptions: PublicKeyCredentialCreationOptions = {
    ...options, // Giữ nguyên các biến khác
    challenge: base64urlToUint8Array(options.challenge), 
    user: {
      ...options.user,
      id: base64urlToUint8Array(options.user.id),
    },
    // Map lại danh sách ID loại trừ (nếu có)
    excludeCredentials: options.excludeCredentials?.map((cred: any) => ({
      ...cred,
      id: base64urlToUint8Array(cred.id),
    })),
  };

  try {
    const credential = await navigator.credentials.create({
      publicKey: publicKeyCredentialCreationOptions,
    }) as PublicKeyCredential;

    if (!credential) throw new Error('Không thể tạo passkey');

    const response = credential.response as AuthenticatorAttestationResponse;

    return {
      id: credential.id,
      rawId: uint8ArrayToBase64url(new Uint8Array(credential.rawId)),
      response: {
        clientDataJSON: uint8ArrayToBase64url(new Uint8Array(response.clientDataJSON)),
        attestationObject: uint8ArrayToBase64url(new Uint8Array(response.attestationObject)),
        transports: response.getTransports ? response.getTransports() : [],
      },
      type: credential.type,
      clientExtensionResults: credential.getClientExtensionResults(),
      authenticatorAttachment: (credential as any).authenticatorAttachment,
    };
  } catch (error: any) {
    if (error.name === 'NotAllowedError') {
      throw new Error('Người dùng đã hủy đăng ký passkey');
    } else if (error.name === 'InvalidStateError') {
      throw new Error('Passkey này đã được đăng ký trước đó');
    } else {
      throw new Error(`Lỗi đăng ký passkey: ${error.message}`);
    }
  }
};

/**
 * Start passkey authentication
 */
export const startPasskeyAuthentication = async (options: any): Promise<any> => {
  if (!isWebAuthnSupported()) {
    throw new Error('WebAuthn không được hỗ trợ trên trình duyệt này');
  }

  const publicKeyCredentialRequestOptions: PublicKeyCredentialRequestOptions = {
    ...options, // Giữ nguyên các biến gốc
    challenge: base64urlToUint8Array(options.challenge),
    // Map lại danh sách ID được phép xác thực
    allowCredentials: options.allowCredentials?.map((cred: any) => ({
      ...cred,
      id: base64urlToUint8Array(cred.id),
      type: 'public-key' as PublicKeyCredentialType,
    })),
  };

  try {
    const credential = await navigator.credentials.get({
      publicKey: publicKeyCredentialRequestOptions,
    }) as PublicKeyCredential;

    if (!credential) throw new Error('Không thể xác thực với passkey');

    const response = credential.response as AuthenticatorAssertionResponse;

    return {
      id: credential.id,
      rawId: uint8ArrayToBase64url(new Uint8Array(credential.rawId)),
      response: {
        clientDataJSON: uint8ArrayToBase64url(new Uint8Array(response.clientDataJSON)),
        authenticatorData: uint8ArrayToBase64url(new Uint8Array(response.authenticatorData)),
        signature: uint8ArrayToBase64url(new Uint8Array(response.signature)),
        userHandle: response.userHandle
          ? uint8ArrayToBase64url(new Uint8Array(response.userHandle))
          : undefined,
      },
      type: credential.type,
      clientExtensionResults: credential.getClientExtensionResults(),
      authenticatorAttachment: (credential as any).authenticatorAttachment,
    };
  } catch (error: any) {
    if (error.name === 'NotAllowedError') {
      throw new Error('Người dùng đã hủy xác thực');
    } else {
      throw new Error(`Lỗi xác thực passkey: ${error.message}`);
    }
  }
};