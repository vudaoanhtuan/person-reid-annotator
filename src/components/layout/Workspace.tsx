import { useDatasetStore } from "../../store/useDatasetStore";
import PersonList from "../sidebar/PersonList";
import ImageGrid from "../workspace/ImageGrid";
import SelectionToolbar from "../workspace/SelectionToolbar";
import TrashPanel from "../trash/TrashPanel";
import AppLayout from "./AppLayout";
import LeftSidebar from "./LeftSidebar";
import MainArea from "./MainArea";
import RightSidebar from "./RightSidebar";
import Splitter from "./Splitter";
import StatusBar from "./StatusBar";

export default function Workspace() {
  const personCount = useDatasetStore((s) => s.personIds.length);
  const trashCount = useDatasetStore((s) => s.trashImages.length);

  return (
    <AppLayout statusBar={<StatusBar />}>
      <LeftSidebar title="Persons" count={personCount}>
        <PersonList />
      </LeftSidebar>
      <Splitter />
      <MainArea>
        <SelectionToolbar />
        <ImageGrid />
      </MainArea>
      <Splitter />
      <RightSidebar title="Trash" count={trashCount}>
        <TrashPanel />
      </RightSidebar>
    </AppLayout>
  );
}
