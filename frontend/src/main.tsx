import "@fontsource-variable/plus-jakarta-sans";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import "./gaya/dasar.css";
import { Beranda } from "./halaman/Beranda.tsx";
import { Masuk } from "./halaman/Masuk.tsx";
import { Pemilik } from "./halaman/Pemilik.tsx";
import { Penghuni } from "./halaman/Penghuni.tsx";
import { Pesan } from "./halaman/Pesan.tsx";
import { PenyediaSesi } from "./sesi.tsx";

createRoot(document.getElementById("akar")!).render(
  <StrictMode>
    <BrowserRouter>
      <PenyediaSesi>
        <Routes>
          <Route path="/" element={<Beranda />} />
          <Route path="/kamar/:nomor" element={<Beranda />} />
          <Route path="/pesan/:nomor" element={<Pesan />} />
          <Route path="/masuk" element={<Masuk />} />
          <Route path="/penghuni" element={<Penghuni />} />
          <Route path="/pemilik" element={<Pemilik />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </PenyediaSesi>
    </BrowserRouter>
  </StrictMode>,
);
