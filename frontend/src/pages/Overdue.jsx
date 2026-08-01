import TaskView from "./TaskView";

export default function Overdue() {
  return (
    <TaskView
      view="overdue"
      title="Atrasadas"
      subtitle="Tareas con fecha vencida"
    />
  );
}
