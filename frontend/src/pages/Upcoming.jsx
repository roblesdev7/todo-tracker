import TaskView from "./TaskView";

export default function Upcoming() {
  return (
    <TaskView
      view="upcoming"
      title="Próximos 7 días"
      subtitle="Lo que viene esta semana"
    />
  );
}
