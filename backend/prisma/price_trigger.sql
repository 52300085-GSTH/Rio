CREATE TABLE IF NOT EXISTS "PriceAuditLog" (
    "id" TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
    "roomTypeId" TEXT,
    "oldPrice" DOUBLE PRECISION,
    "newPrice" DOUBLE PRECISION,
    "changePercent" DOUBLE PRECISION,
    "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE OR REPLACE FUNCTION notify_large_price_change()
RETURNS TRIGGER AS $$
DECLARE
    price_diff_percent DOUBLE PRECISION;
BEGIN
    IF OLD."basePrice" > 0 THEN
        price_diff_percent := ABS(NEW."basePrice" - OLD."basePrice") / OLD."basePrice" * 100;
        
        IF price_diff_percent > 50 THEN
            INSERT INTO "PriceAuditLog" ("roomTypeId", "oldPrice", "newPrice", "changePercent")
            VALUES (OLD.id, OLD."basePrice", NEW."basePrice", price_diff_percent);
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_price_change_alert ON "room_types";
CREATE TRIGGER trg_price_change_alert
AFTER UPDATE OF "basePrice" ON "room_types"
FOR EACH ROW
EXECUTE FUNCTION notify_large_price_change();
