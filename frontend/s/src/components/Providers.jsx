"use client";

import { MotionConfig } from "framer-motion";
import { ToastContainer } from "react-toastify";
import { AuthProvider } from "@/context/AuthContext";

export default function Providers({ children }) {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>{children}</AuthProvider>
      <ToastContainer position="top-right" autoClose={3000} theme="light" />
    </MotionConfig>
  );
}
