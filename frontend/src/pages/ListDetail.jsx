import { useParams } from "react-router-dom";
import { useEffect } from "react";
import { useTodo } from "../context/TodoContext";
import TaskView from "./TaskView";

export default function ListDetail() {
  const { id } = useParams();
  const { lists, fetchLists } = useTodo();
  const list = lists.find((l) => String(l.id) === String(id));

  useEffect(() => {
    fetchLists();
  }, [fetchLists]);

  return (
    <TaskView
      view="list"
      listId={id}
      title={list ? `${list.icon} ${list.name}` : "Lista"}
      subtitle={list ? `${list.open_count ?? 0} pendientes` : ""}
    />
  );
}
