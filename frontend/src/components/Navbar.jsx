import { Link } from 'react-router-dom';
import { useAuth } from '../useAuth';
import { ShieldAlert, LogOut, User } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <nav className="backdrop-blur-md bg-dark-900/80 border-b border-white/10 sticky top-0 z-50">
      <div className="max-w-[95%] 2xl:max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 group">
              <ShieldAlert className="h-8 w-8 text-primary-400 group-hover:scale-110 transition-transform" />
              <span className="font-heading font-bold text-xl tracking-tight hidden sm:block bg-gradient-to-r from-primary-500 to-accent-gold bg-clip-text text-transparent">
                Smart Grievance
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:block text-sm text-gray-400 font-mono">
              ROLE:<span className="text-primary-400 ml-1">{user.role.toUpperCase()}</span>
            </div>

            <div className="flex items-center gap-2 bg-black/50 px-4 py-1.5 rounded-full border border-white/10 shadow-[0_0_15px_-5px_rgba(247,147,26,0.1)]">
              <User className="w-4 h-4 text-primary-400" />
              <span className="text-sm font-mono text-gray-200">{user.name}</span>
            </div>

            <button
              onClick={logout}
              className="text-gray-400 hover:text-primary-400 p-2 rounded-full hover:bg-white/5 transition-all"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
