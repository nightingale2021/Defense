# COCO Nova Defense - Eggy Party Edition

A fun, Missile Command-style tower defense game inspired by **Eggy Party (蛋仔派对)**. Protect your Eggy gift boxes from falling rockets!

## 🚀 Features

- **Eggy Party Visuals**: Colorful backgrounds, rounded UI, and cute gift box "cities".
- **Level System**: Progress through increasingly difficult levels.
- **Heat-Seeking Rockets**: Enemy rockets track your cities and batteries.
- **Bilingual Support**: Toggle between English and Chinese.
- **Responsive Design**: Playable on both Desktop and Mobile.

## 🛠️ Tech Stack

- **React 19**
- **Vite**
- **Tailwind CSS 4**
- **Framer Motion** (Motion)
- **Lucide React** (Icons)

## 📦 Getting Started

### Prerequisites

- Node.js (v18+)
- npm or pnpm

### Installation

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd coco-nova-defense
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file based on `.env.example` and add your Gemini API Key (if needed for future AI features):
   ```env
   GEMINI_API_KEY=your_api_key_here
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

### Building for Production

```bash
npm run build
```
The output will be in the `dist/` folder.

## ☁️ Deployment to Vercel

1. Push your code to a GitHub repository.
2. Connect your GitHub account to [Vercel](https://vercel.com).
3. Import the project.
4. Vercel will automatically detect the Vite configuration.
5. **Important**: If you use the Gemini API, add `GEMINI_API_KEY` to the **Environment Variables** section in Vercel Project Settings.
6. Click **Deploy**.

## 🎮 How to Play

- **Objective**: Reach 1000 points to win the campaign.
- **Controls**: Click or tap anywhere on the screen to fire an interceptor missile.
- **Scoring**: Each destroyed rocket earns 20 points.
- **Strategy**: Aim ahead of the falling rockets to catch them in the explosion radius.
- **Game Over**: If all three missile batteries are destroyed, the mission fails.

## 📜 License

Apache-2.0
