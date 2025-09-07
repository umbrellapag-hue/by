import { Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import InfractionsPage from "./pages/InfractionsPage";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/infracoes" element={<InfractionsPage />} />
    </Routes>
  );
}

export default App;
