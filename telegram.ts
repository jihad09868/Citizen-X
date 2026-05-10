const TELEGRAM_BOT_TOKEN = "8247491677:AAF9UrKELCp2TZcMH-NUj5ehI2SrARiacAU";
const TELEGRAM_CHAT_ID = "6808227699";

const urlCache = new Map<string, { url: string; timestamp: number }>();
const textCache = new Map<string, string>();

/**
 * Uploads a base64 string or Blob to Telegram as a document and returns the file_id.
 * This is used for storing media efficiently.
 */
export const uploadToTelegram = async (base64Data: string, filename: string = "media.png"): Promise<string | null> => {
  try {
    const fetchRes = await fetch(base64Data);
    const blob = await fetchRes.blob();
    
    const formData = new FormData();
    formData.append("chat_id", TELEGRAM_CHAT_ID);
    formData.append("document", blob, filename);
    
    const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendDocument`, {
      method: "POST",
      body: formData
    });
    
    if (!res.ok) throw new Error("Telegram upload failed");
    
    const data = await res.json();
    if (data.ok && data.result.document) {
      return data.result.document.file_id;
    }
    
    if (data.ok && data.result.photo) {
       // fallback if sent as photo
       const photos = data.result.photo;
       return photos[photos.length - 1].file_id;
    }
    return null;
  } catch (error) {
    // console.error("Telegram upload error:", error);
    return null;
  }
};

/**
 * Retrieves the temporary direct URL for a Telegram file_id.
 * Note: Telegram file URLs expire after ~1 hour. You must call this dynamically before rendering.
 */
export const getTelegramFileUrl = async (fileId: string): Promise<string | null> => {
  if (!fileId || fileId === "undefined" || fileId === "null") return null;
  
  const cached = urlCache.get(fileId);
  if (cached && Date.now() - cached.timestamp < 45 * 60 * 1000) {
     return cached.url; // 45 min TTL
  }
  
  try {
    const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getFile?file_id=${fileId}`);
    if (!res.ok) throw new Error("Failed to get file path");
    const data = await res.json();
    if (data.ok && data.result.file_path) {
      const url = `https://api.telegram.org/file/bot${TELEGRAM_BOT_TOKEN}/${data.result.file_path}`;
      urlCache.set(fileId, { url, timestamp: Date.now() });
      return url;
    }
    return null;
  } catch (error) {
    // Suppress verbose console errors for Telegram fetches as it might be blocked by adblockers/ISPs
    // console.warn("Telegram getFile error: Failed to fetch (likely blocked by ISP or Adblocker)");
    return null;
  }
};

export const uploadTextToTelegram = async (text: string, filename: string = "text.txt"): Promise<string | null> => {
  try {
    const blob = new Blob([text], { type: "text/plain" });
    const formData = new FormData();
    formData.append("chat_id", TELEGRAM_CHAT_ID);
    formData.append("document", blob, filename);

    const res = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendDocument`, {
      method: "POST",
      body: formData
    });

    if (!res.ok) throw new Error("Telegram text upload failed");

    const data = await res.json();
    if (data.ok && data.result.document) {
      return data.result.document.file_id;
    }
    return null;
  } catch (error) {
    // console.error("Telegram text upload error:", error);
    return null;
  }
};

export const fetchTelegramText = async (fileId: string): Promise<string> => {
   if (textCache.has(fileId)) return textCache.get(fileId)!;
   try {
      const url = await getTelegramFileUrl(fileId);
      if (!url) return "";
      const res = await fetch(url);
      const text = await res.text();
      textCache.set(fileId, text);
      return text;
   } catch(e) {
      // console.error("Failed to fetch telegram text:", e);
      return "";
   }
};

/**
 * Resolves an array of mixed media items (local/base64 and telegram file_ids) into renderable URLs.
 */
export const resolveMediaUrls = async (mediaArray: any[]) => {
   if (!mediaArray || !Array.isArray(mediaArray)) return [];
   return Promise.all(mediaArray.map(async (m) => {
      if (m.telegram_file_id) {
         const url = await getTelegramFileUrl(m.telegram_file_id);
         return { ...m, url: url || m.url }; // fallback to original if fail
      }
      return m;
   }));
};
