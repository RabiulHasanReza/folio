import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./lib/auth";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import WorkPage from "./pages/WorkPage";
import Submit from "./pages/Submit";
import Me from "./pages/Me";
import Admin from "./pages/Admin";
import Browse from "./pages/Browse";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/books" element={<Browse type="book" />} />
          <Route path="/stories" element={<Browse type="story" />} />
          <Route path="/poems" element={<Browse type="poem" />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="/works/:id" element={<WorkPage />} />
          <Route path="/submit" element={<Submit />} />
          <Route path="/me" element={<Me />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<Landing />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
