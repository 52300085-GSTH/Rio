/**
 * Utility to export data to CSV and trigger download
 * @param data Array of objects to be exported
 * @param filename Name of the file (without extension)
 * @param headers Optional custom headers for the CSV
 */
export const exportToCSV = (data: any[], filename: string, headers?: string[]) => {
  if (!data || !data.length) {
    console.error("No data to export");
    return;
  }

  // Get keys from first object if headers not provided
  const keys = headers || Object.keys(data[0]);
  
  // Construct CSV content
  const csvContent = [
    keys.join(","), // Header row
    ...data.map(item => 
      keys.map(key => {
        let value = item[key];
        // Handle values that might contain commas or newlines
        if (typeof value === 'string') {
          value = `"${value.replace(/"/g, '""')}"`;
        } else if (value === null || value === undefined) {
          value = "";
        }
        return value;
      }).join(",")
    )
  ].join("\n");

  // Create blob and download
  const blob = new Blob(["\ufeff" + csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
};
