import { initializeEditor } from "./editor/editor";
import { initializeInstallation } from "./installation";
import { registerOffline } from "./offline";
import "./styles.css";

initializeEditor();
initializeInstallation();
registerOffline();
