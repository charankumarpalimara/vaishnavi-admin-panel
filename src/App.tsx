import React from "react";
import { BrowserRouter } from "react-router-dom";
import { FirebaseAnalytics } from "@/shared/components";
import { AppRouter } from "@/router";

export function App() {
  return (
    <BrowserRouter>
      <FirebaseAnalytics />
      <AppRouter />
    </BrowserRouter>
  );
}

export default App;
