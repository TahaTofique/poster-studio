# Polished Poster Studio

An interactive, premium, browser-based product poster generator. Upload any product picture, remove the background instantly using on-device AI, and style it into a gorgeous commercial-grade poster with shadows, glows, and typographic layouts.

## Live Hosting via GitHub Pages

This project is built using vanilla HTML, CSS, and modern JavaScript, making it perfectly optimized for free hosting on GitHub Pages.

### Setup Instructions

1.  **Create a New Repository:**
    *   Log in to your GitHub account and click **New** to create a repository.
    *   Name it (e.g., `polished-poster-studio`).
    *   Set it to **Public** and click **Create repository**.
2.  **Upload the Files:**
    *   Upload all project files (`index.html`, `index.css`, `app.js`, `README.md`) directly into the root of your repository.
    *   Alternatively, push them using Git:
        ```bash
        git init
        git add .
        git commit -m "Initial commit of Polished Poster Studio"
        git branch -M main
        git remote add origin https://github.com/YOUR_USERNAME/polished-poster-studio.git
        git push -u origin main
        ```
3.  **Enable GitHub Pages:**
    *   Go to the **Settings** tab in your GitHub repository.
    *   In the left sidebar, click on **Pages** (under the "Code and automation" section).
    *   Under **Build and deployment**, select **Deploy from a branch** as the source.
    *   Under **Branch**, select `main` and set the folder to `/ (root)`.
    *   Click **Save**.
4.  **Launch Your Studio:**
    *   After a minute, GitHub will display your live URL at the top of the Pages settings page (e.g., `https://YOUR_USERNAME.github.io/polished-poster-studio/`).

---

## Features

*   **AI Background Removal:** Removes backgrounds locally inside the browser using WebAssembly. No API keys or server-side requests are made, keeping data 100% private.
*   **Fallback Blend Modes:** If WebAssembly is unsupported, seamlessly blends background colors using HTML Canvas blend modes (e.g., `multiply` for white backgrounds).
*   **Category Presets:** Instantly loads customized typography, color palettes, background spotlights, and floating particle layers designed specifically for Cosmetics, Tech, Fashion, Food, and Sports products.
*   **Direct Drag-and-Drop Canvas:** Click and drag the product directly on the live preview canvas to position it, or use the fine-tuning sliders.
*   **Premium Effects Engine:** Adds high-fidelity depth elements:
    *   *Radial Backglow:* Adds a soft, glowing neon halo behind the product.
    *   *Floor Reflections:* Generates an organic glass-reflection base.
    *   *Soft Drop Shadows:* Blurs and shapes floor shadows to ground the product.
    *   *Vignettes:* Darkens edges slightly for a cinematic lighting feel.
*   **High-Resolution PNG Exports:** Downloads the final poster as a crisp PNG at full retina resolution.
