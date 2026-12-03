import { Link } from "react-router-dom";
import { Icon } from "./Icon";
import { useAuth } from "../lib/auth";

export function SiteHeader() {
  const { user } = useAuth();
  return (
    <header className="site-header">
      <Link className="wordmark" to="/" aria-label="Folio home">
        <span className="logo-icon"><Icon name="book" size={23} /></span>
        folio<span className="logo-dot">.</span>
      </Link>
      <nav aria-label="Main navigation">
        <Link to="/">Discover</Link>
        <Link to="/books">Books</Link>
        <Link to="/stories">Stories</Link>
        <Link to="/poems">Poems</Link>
        <Link to="/submit">Share yours</Link>
        {user?.role === "admin" && <Link to="/admin">Admin</Link>}
      </nav>
      <div className="header-actions">
        <Link className="text-link" to={user ? "/me" : "/login"}>{user ? user.name.split(" ")[0] : "Sign in"}</Link>
      </div>
    </header>
  );
}
