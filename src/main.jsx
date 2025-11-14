import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// Iconify script: we also inject global Iconify by adding script tag to document
const s = document.createElement('script');
s.src = "https://code.iconify.design/3/3.1.0/iconify.min.js";
s.defer = true;
document.head.appendChild(s);

createRoot(document.getElementById('root')).render(<App />);
