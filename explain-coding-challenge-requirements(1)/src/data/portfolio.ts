import * as shots from "../assets/shots";

export const profile = {
  name: "Urooj Ahmad",
  role: "Full Stack Developer",
  email: "hayag972@gmail.com",
  handle: "@urooj0b",
  github: "https://github.com/01urooj",
  githubLabel: "github.com/01urooj",
  linkedin: "https://www.linkedin.com/in/haya-gull-370887446",
  linkedinLabel: "in/haya-gull-370887446",
};

export const skillGroups = [
  {
    id: "frontend",
    title: "Frontend",
    note: "Interfaces people enjoy using",
    skills: ["HTML", "CSS", "JavaScript", "Responsive Design"],
  },
  {
    id: "backend",
    title: "Backend",
    note: "Logic, data and secure access",
    skills: ["Python", "Flask", "REST APIs", "Authentication", "Database Design"],
  },
];

export type ToolCategory = "AI / Vision" | "Backend" | "Data" | "Tooling" | "Frontend";

export const toolbox: { name: string; category: ToolCategory }[] = [
  { name: "OpenCV", category: "AI / Vision" },
  { name: "Flask", category: "Backend" },
  { name: "NumPy", category: "Data" },
  { name: "Pandas", category: "Data" },
  { name: "Git", category: "Tooling" },
  { name: "VS Code", category: "Tooling" },
  { name: "REST APIs", category: "Backend" },
  { name: "Responsive UI", category: "Frontend" },
];

export type Project = {
  slug: string;
  title: string;
  name: string;
  category: "Web App" | "AI & Vision" | "Desktop AI";
  summary: string;
  description: string;
  highlights: string[];
  stack: string[];
  image: string;
  gallery?: { src: string; caption: string }[];
  live?: string;
  repo: string;
  accent: string;
};

export const projects: Project[] = [
  {
    slug: "airplane-seat-reservation",
    title: "SkyFly",
    name: "Online Airplane Seat Reservation System",
    category: "Web App",
    summary: "A flight booking web app where travellers create an account and reserve airplane seats online.",
    description:
      "SkyFly is an online airplane seat reservation system. Travellers sign in or register for an account, then move into the booking flow to reserve their seat. The interface uses an elegant dark theme with a focused, distraction-free sign-in experience.",
    highlights: ["Sign in and registration flow", "Online seat reservation", "Elegant, responsive dark interface"],
    stack: ["HTML", "CSS", "JavaScript", "Database"],
    image: shots.airplane,
    live: "https://celadon-starship-86d429.netlify.app/",
    repo: "https://github.com/01urooj/online-air-plane-seat-reservation-system",
    accent: "#f2c46d",
  },
  {
    slug: "bus-seats-booking",
    title: "Wayfare",
    name: "Bus Seats Booking",
    category: "Web App",
    summary: "An online bus ticketing site where users search routes, choose a travel date and book their exact seat.",
    description:
      "Wayfare lets users book their bus seats online. Travellers choose where they are leaving from and going to, pick a travel date and the number of travellers, then search coaches and select the seat they want.",
    highlights: ["Route and date search", "Seat selection", "Traveller count and quick date picks", "Responsive layout"],
    stack: ["Responsive UI", "Seat booking", "Route search"],
    image: shots.bus,
    live: "https://jovial-pika-bbd388.netlify.app/",
    repo: "https://github.com/01urooj/Bus-Seats-Booking",
    accent: "#d6f36b",
  },
  {
    slug: "pak-cricket-recognition",
    title: "PakCricketVision",
    name: "Pak Cricket Team Image Recognition System",
    category: "AI & Vision",
    summary: "Identifies Pakistan cricket players from photos through face detection and recognition.",
    description:
      "PakCricketVision identifies each player through a face recognition pipeline. Users upload a photo or use the camera; faces are detected, aligned with facial landmarks and matched against an enrolled player database. The project includes a reference dataset of Pakistan team players, plus training, squad and history views.",
    highlights: ["Camera or photo upload", "Multi-face detection and matching", "Train with reference photos", "Squad and scan history views"],
    stack: ["Python", "Flask", "OpenCV", "NumPy", "SQLite", "JavaScript"],
    image: shots.cricket,
    live: "https://earnest-lolly-18996e.netlify.app",
    repo: "https://github.com/01urooj/Pak-Cricket-Team-Image-Recognition-System",
    accent: "#4ade9a",
  },
  {
    slug: "face-emotion-detection",
    title: "FaceIQ",
    name: "Human Face Emotions Detection System",
    category: "AI & Vision",
    summary: "A final year project that detects human emotions from single faces and group images.",
    description:
      "FaceIQ is my final year project: an AI face emotion detection system. After signing in, users analyse either a single face or a group photo. The Flask backend handles registration, login and sessions with SQLite, while face-api.js runs the face detection and expression analysis in the browser.",
    highlights: ["Single face and group photo detection", "Emotion, age and gender analysis", "User registration and login", "Detection history"],
    stack: ["Python", "Flask", "SQLite", "JavaScript", "face-api.js"],
    image: shots.emotion,
    gallery: [{ src: shots.emotionLogin, caption: "Account sign-in screen" }],
    repo: "https://github.com/01urooj/Human-Face-Emotions-Detection-System",
    accent: "#8b9cff",
  },
  {
    slug: "ai-desktop-voice-assistant",
    title: "Jarvis",
    name: "AI Desktop Personal Voice Assistant",
    category: "Desktop AI",
    summary: "A personal voice assistant that controls PC commands, speaks responses and opens the web.",
    description:
      "Jarvis is a desktop voice assistant built with Python. It listens for voice commands, replies with text-to-speech, controls system actions, opens websites and applications, and keeps reminders and chat history. Its interface is a web front end connected to Python through Eel.",
    highlights: ["Voice commands and text-to-speech", "PC and system control", "Opens websites and apps", "Reminders, chat history and login"],
    stack: ["Python", "Eel", "SpeechRecognition", "pyttsx3", "SQLite", "JavaScript"],
    image: shots.jarvis,
    gallery: [{ src: shots.jarvisBoot, caption: "Assistant start-up screen" }],
    repo: "https://github.com/01urooj/AI-Desktop-Personal-Voice-Assistant-",
    accent: "#38c8ff",
  },
];
