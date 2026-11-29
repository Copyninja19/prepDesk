import { Theme } from './settings/types';
import { PrepDesk30WorkspaceFocusStudy } from './components/generated/PrepDesk30WorkspaceFocusStudy';

let theme: Theme = 'light';

function App() {
  function setTheme(theme: Theme) {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  setTheme(theme);

  return (
    <>
      <PrepDesk30WorkspaceFocusStudy />
    </>
  ); // %EXPORT_STATEMENT%
}

export default App;
