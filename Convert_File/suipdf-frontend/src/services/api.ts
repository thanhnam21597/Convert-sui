// Function to handle file conversion
export async function convertFile(file: File, conversionType: string) {
  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("conversionType", conversionType);

    const response = await fetch(`${import.meta.env.VITE_WALRUS_URL}/convert`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Conversion failed with status ${response.status}`);
    }

    const result = await response.json();
    return {
      success: true,
      url: result.url,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error.message,
    };
  }
}