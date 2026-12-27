import { Outlet } from 'react-router-dom';

/** The settings pages are listed in the main sidebar, so this only holds the page itself. */
export default function SettingsLayout() {
  return <Outlet />;
}
