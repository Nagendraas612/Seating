import React from "react";
import { createRoot } from "react-dom/client";
import SeatingModule from "./SeatingModule.jsx";
import "../style.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <SeatingModule />
  </React.StrictMode>
);
