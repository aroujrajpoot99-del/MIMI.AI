# MIMI AI — Android / Expo starter

MIMI AI is a React Native + Expo AI chat app with a separate Node.js backend.
The Gemini API key stays on the backend; **never put it in the mobile app or commit it to GitHub**.

## Included
- Modern dark/light chat interface
- Gemini chat through a backend endpoint
- Local chat persistence
- Image attachment and image understanding
- Text-to-speech replies
- New chat / clear chat
- Backend health endpoint and basic rate limiting

## 1. Requirements
- Node.js 20 or newer
- Expo Go for quick phone testing, or Android Studio / EAS for an APK
- A Gemini API key
- A publicly reachable backend URL for a built phone app

## 2. Start the backend
```bash
cd backend
cp .env.example .env
```
Put your Gemini API key in `backend/.env`:
```env
GEMINI_API_KEY=YOUR_KEY
PORT=3000
```
Then run:
```bash
npm install
npm start
```
Check `http://localhost:3000/health`.

For a physical phone, `localhost` points to the phone, not your computer. Use your computer's LAN IP while testing on the same Wi-Fi, or deploy the backend and use its HTTPS URL.

## 3. Start the app
In the project root:
```bash
npm install
```
Create `.env` from `.env.example` and set:
```env
EXPO_PUBLIC_API_URL=https://YOUR-BACKEND-DOMAIN
```
Then:
```bash
npx expo start
```
Scan the QR code using Expo Go.

## 4. Build Android APK with EAS
Install and configure EAS:
```bash
npm install -g eas-cli
eas login
eas build:configure
```
Create `eas.json`:
```json
{
  "build": {
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" }
    },
    "production": {}
  }
}
```
Build:
```bash
eas build --platform android --profile preview
```
EAS will provide the APK build link when the build finishes.

## 5. Push to GitHub
Create a new empty GitHub repository, then:
```bash
git init
git add .
git commit -m "Initial MIMI AI app"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```
Do not upload `.env` files. They are ignored by `.gitignore`.

## Important production notes
- Add authentication before sharing the backend publicly.
- Configure CORS to allow only your app's intended origins where applicable.
- Add usage limits and monitor Gemini costs.
- Provide a privacy policy before collecting or storing personal data.
- Chat history is stored locally on the device. It is not synced to a cloud account.
- Voice input (speech-to-text) is not included in this first source version; spoken replies are included.
