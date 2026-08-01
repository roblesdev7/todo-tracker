import TaskView from "./TaskView";
import OverdueAlert from "../components/tasks/OverdueAlert";

export default function Today() {
  return (
    <div className="space-y-4">
      <OverdueAlert />
      <TaskView
        view="today"
        title="Hoy"
        subtitle="Tareas para hoy y fijadas"
        pinnedToToday
      />
    </div>
  );
}
