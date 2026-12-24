import { useState } from "react";
import AppIcon from "@/shared/ui/atoms/AppIcon/AppIcon";
import { AppTextInput } from "@/shared/ui/atoms/AppTextInput";
import AppButton from "@/shared/ui/atoms/AppButton/AppButton";
import { cn } from "@/shared/lib/cn";
import type { StudyTodo } from "@/entities/study-day/model/study-day.type";

interface TodoListProps {
  todos: StudyTodo[];
  /** 어제 못 끝낸 할 일 */
  leftovers: StudyTodo[];
  onChange: (todos: StudyTodo[]) => void;
}

function createTodo(text: string): StudyTodo {
  return { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, text, done: false };
}

/** 직접 적는 할 일 */
export function TodoList({ todos, leftovers, onChange }: TodoListProps) {
  const [text, setText] = useState("");

  return (
    <div>
      <ul className="list-none">
        {todos.map((todo) => (
          <li key={todo.id} className="flex items-center">
            <button
              type="button"
              role="checkbox"
              aria-checked={todo.done}
              onClick={() => onChange(todos.map((item) => (item.id === todo.id ? { ...item, done: !item.done } : item)))}
              className="flex items-center gap-3 flex-1 min-w-0 min-h-[48px] text-left"
            >
              <span
                className={cn(
                  "flex items-center justify-center shrink-0 w-6 h-6 rounded-full border-2 transition-colors",
                  todo.done ? "border-primary bg-primary text-white" : "border-gray-300",
                )}
              >
                {todo.done && <AppIcon name="check" size={14} />}
              </span>
              <span className={cn("text-base", todo.done ? "text-textSecondary line-through" : "text-text")}>{todo.text}</span>
            </button>
            <button
              type="button"
              aria-label={`${todo.text} 삭제`}
              onClick={() => onChange(todos.filter((item) => item.id !== todo.id))}
              className="flex items-center justify-center w-10 h-10 -mr-2 text-gray-400 hover:text-error"
            >
              <AppIcon name="x-mark" size={16} />
            </button>
          </li>
        ))}
      </ul>

      <form
        className="flex gap-2 mt-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!text.trim()) return;
          onChange([...todos, createTodo(text.trim())]);
          setText("");
        }}
      >
        <AppTextInput
          aria-label="할 공부"
          placeholder="할 공부를 적어 보세요"
          maxLength={100}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <AppButton type="submit" variant="outline" color="gray" disabled={!text.trim()}>
          추가
        </AppButton>
      </form>

      {leftovers.length > 0 && (
        <button
          type="button"
          onClick={() => onChange([...todos, ...leftovers.map((todo) => createTodo(todo.text))])}
          className="mt-3 min-h-[40px] text-sm font-semibold text-primary"
        >
          어제 못 한 {leftovers.length}개 가져오기
        </button>
      )}
    </div>
  );
}
