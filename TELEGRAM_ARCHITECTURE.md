# Telegram Media & Relay Architecture

## 1. Full System Architecture Diagram (Hybrid Approach)

```text
+-----------------------+           +-----------------------+           +-----------------------+
|                       |           |                       |           |                       |
|   Client Application  |<--------->|  Firebase Auth        |           |  Telegram Bot API     |
|   (React / Next.js)   |  Tokens   |  (Identity Layer)     |           |  (Storage / Relay)    |
|                       |           |                       |           |                       |
+-----------+-----------+           +-----------------------+           +-----------+-----------+
            |                               |                                       ^
            | Read/Write Metadata           | (Sign Up / Logs in)                   |
            |                               v                                       |
+-----------v-----------+           +-----------------------+                       |
|                       |<--------->|                       |                       |
|  Firestore / RTDB     |           |  Current Web App      |-----------------------+
|  (Index & Metadata)   |           |  (Client-side logic)  |   Upload Media & Get file_id
|                       |           |                       |   Resolve file_id to URL
+-----------------------+           +-----------------------+
```

## 2. Minimal Database Schema (Optimized)

### Users Collection
```json
{
  "user_id": "uid...",
  "name": "John Doe",
  "telegram_file_id_profile": "AgACAgQAAxkBAAE...", // Optional
  "metadata": "..."
}
```

### Posts Collection
```json
{
  "post_id": "auto_generated",
  "authorId": "uid...",
  "text": "Hello world",
  "timestamp": 1712345678,
  "media": [
    {
      "type": "image",
      "telegram_file_id": "BQACAgQAAxkBAAE..."
    }
  ],
  "reactionsCount": 10,
  "commentsCount": 2
}
```

### Chats Collection (Global or Direct)
```json
{
  "message_id": "auto_generated",
  "senderId": "uid...",
  "receiverId": "uid_or_global",
  "text": "Hi!",
  "telegram_file_id": "BQACAg...", // For voice notes/images
  "message_type": "text | image | audio",
  "timestamp": 1712345678
}
```

## 3. Upload Handler Logic (Media → Telegram → Database)
When a user uploads a post:
1. Extract media out of the post creation payload.
2. Call `uploadToTelegram(base64Data, filename)`.
3. Receive a `telegram_file_id` back from Telegram.
4. Replace the rich media blob with the lightweight `telegram_file_id`.
5. Store the optimized payload inside Firestore/RTDB.

**Upload Flow snippet:**
```javascript
import { uploadToTelegram } from './lib/telegram';

async function handlePostUpload(text, myImageBase64) {
  let fileId = null;
  if(myImageBase64) {
    fileId = await uploadToTelegram(myImageBase64, "post_image.png");
  }
  
  // Save to DB
  await set(push(ref(db, 'posts')), {
     text,
     timestamp: Date.now(),
     media: fileId ? [{ telegram_file_id: fileId }] : []
  });
}
```

## 4. Feed Loader Logic
Telegram `file_path`s expire within 60 minutes. Therefore, you must dynamically resolve `file_ids` into real image URLs just before rendering.
```javascript
import { getTelegramFileUrl } from './lib/telegram';

useEffect(() => {
   const unsub = onValue(ref(db, 'posts'), async (snapshot) => {
      const posts = snapshot.val();
      for(let key in posts) {
         if(posts[key].media) {
             for(let m of posts[key].media) {
                 m.url = await getTelegramFileUrl(m.telegram_file_id);
             }
         }
      }
      setFeed(posts);
   });
}, []);
```

## 5. Security Settings & Best Practices

1. **Token Protection:** Since we are using standard React (Vite) client-side delivery for this app template right now, the bot API token handles uploads straight from the browser. In a production app, the `telegram.ts` functions must be moved into a serverless backend / Edge Function so the token isn't readable in the browser's developer tools.
2. **Abuse Prevention:** Users cannot overwrite standard Telegram bot data as file uploads are isolated per file_id. Be sure to use Firebase Security Rules to restrict document creation limits (e.g. max 1 post per minute) so users don't spam the bot via your platform.
3. **Bandwidth:** Telegram does not charge for bandwidth or storage, which makes this highly cost effective.
