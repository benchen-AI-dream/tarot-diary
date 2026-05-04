import { NavLink } from 'react-router-dom'

function NavBar() {
  const linkBase = "px-3 py-2 font-serif-tc text-sm tracking-[0.4em] transition-colors"
  const linkInactive = "text-cream-200/40 hover:text-ember-300"
  const linkActive = "text-ember-400"

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-ink-950/60 border-b border-ink-700/50">
      <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">

        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-ember-400 shadow-[0_0_10px_rgba(212,165,116,0.6)]"></div>
          <span className="font-display text-sm tracking-[0.25em] text-cream-50">
            塔羅日記
          </span>
        </div>

        <div className="flex items-center gap-1">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `${linkBase} ${isActive ? linkActive : linkInactive}`
            }
          >
            抽牌
          </NavLink>
          <span className="text-ink-600">·</span>
          <NavLink
            to="/custom"
            className={({ isActive }) =>
              `${linkBase} ${isActive ? linkActive : linkInactive}`
            }
          >
            選牌
          </NavLink>
          <span className="text-ink-600">·</span>
          <NavLink
            to="/journal"
            className={({ isActive }) =>
              `${linkBase} ${isActive ? linkActive : linkInactive}`
            }
          >
            日記
          </NavLink>
          <span className="text-ink-600">·</span>
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `${linkBase} ${isActive ? linkActive : linkInactive}`
            }
          >
            設定
          </NavLink>
        </div>

      </div>
    </nav>
  )
}

export default NavBar