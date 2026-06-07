import { useDatasetStore } from "./store/useDatasetStore";
import { useNativeMenu } from "./hooks/useNativeMenu";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import Landing from "./components/Landing";
import Workspace from "./components/layout/Workspace";
import ErrorToast from "./components/ErrorToast";

export default function App() {
  const root = useDatasetStore((s) => s.root);
  useNativeMenu();
  useKeyboardShortcuts();

  return (
    <div className="h-full w-full">
      {root === null ? <Landing /> : <Workspace />}
      <ErrorToast />
    </div>
  );
}
