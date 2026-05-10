import express from "express";
import { createServer as createViteServer } from "vite";
import { Readable } from "stream";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Add the proxy endpoint for downloading files without CORS issues
  app.get("/api/download", async (req, res) => {
    try {
      const { url, filename } = req.query;
      if (!url || typeof url !== 'string') {
        return res.status(400).json({ error: "Missing url parameter" });
      }

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch from external URL: ${response.statusText}`);
      }
      
      const contentType = response.headers.get("content-type") || "application/octet-stream";
      res.setHeader("Content-Type", contentType);
      
      const finalFilename = typeof filename === 'string' && filename 
          ? filename 
          : "downloaded_file";
          
      res.setHeader("Content-Disposition", `attachment; filename="${finalFilename}"`);
      
      if (response.body) {
        Readable.fromWeb(response.body as any).pipe(res);
      } else {
        res.end();
      }
    } catch (error) {
      console.error("Download proxy error:", error);
      res.status(500).json({ error: "Failed to download file" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // We import path and express logic just in case it's built
    const path = await import("path");
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
