import {
  DndContext, DragOverlay, MouseSensor, TouchSensor, closestCenter, defaultDropAnimationSideEffects,
  useSensor, useSensors, type DragEndEvent, type Modifier,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import {
  Children, createContext, isValidElement, useContext, useState,
  type CSSProperties, type ReactElement, type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Icon, editOnClick } from './components';

/** Long enough not to clash with a tap or with scrolling the page. */
const HOLD = { delay: 350, tolerance: 8 };

const verticalOnly: Modifier = ({ transform }) => ({ ...transform, x: 0 });

const DROP = {
  duration: 220,
  easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)',
  sideEffects: defaultDropAnimationSideEffects({ className: { dragOverlay: 'is-dropping' } }),
};
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const ListContext = createContext<{ enabled: boolean; move: (id: string, step: 1 | -1) => void }>({
  enabled: false,
  move: () => {},
});

interface ItemProps {
  id: string;
  className: string;
  style?: CSSProperties;
  /** A tap anywhere outside the controls in the row. */
  onEdit: () => void;
  children: ReactNode;
}

/**
 * A list whose rows can be moved: hold and drag, or Alt + arrow keys. Children must be
 * SortableItems. While dragging, a lifted copy follows the finger and the row itself
 * becomes an outline of the place where it will land.
 */
export function SortableList(props: {
  ids: string[];
  disabled?: boolean;
  onReorder: (ids: string[]) => void;
  children: ReactNode;
}) {
  const { ids, onReorder } = props;
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: HOLD }),
    useSensor(TouchSensor, { activationConstraint: HOLD }),
  );
  const move = (from: number, to: number) => {
    if (from !== to && from >= 0 && to >= 0 && to < ids.length) onReorder(arrayMove(ids, from, to));
  };
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    if (over) move(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
  };
  const lifted = Children.toArray(props.children).find(
    (child): child is ReactElement<ItemProps> =>
      isValidElement<ItemProps>(child) && child.props.id === activeId,
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={[verticalOnly]}
      onDragStart={({ active }) => {
        setActiveId(String(active.id));
        navigator.vibrate?.(15);
      }}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActiveId(null)}
      accessibility={{ announcements: ANNOUNCEMENTS }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy} disabled={props.disabled}>
        <ListContext
          value={{
            enabled: !props.disabled,
            move: (id, step) => !props.disabled && move(ids.indexOf(id), ids.indexOf(id) + step),
          }}
        >
          <ul className={activeId ? 'list is-sorting' : 'list'}>{props.children}</ul>
        </ListContext>
      </SortableContext>
      {/* Outside of the pages: they are moved, which would shift this copy away from the finger. */}
      {createPortal(
        <DragOverlay wrapperElement="ul" className="drag-overlay" dropAnimation={reducedMotion() ? null : DROP}>
          {lifted && (
            <li className={`${lifted.props.className} is-lifted`} style={lifted.props.style}>
              {lifted.props.children}
              <span className="drag-handle"><Icon name="move" /></span>
            </li>
          )}
        </DragOverlay>,
        document.body,
      )}
    </DndContext>
  );
}

const ANNOUNCEMENTS = {
  onDragStart: () => 'Przenoszenie rozpoczęte.',
  onDragOver: () => undefined,
  onDragEnd: () => 'Pozycja została zmieniona.',
  onDragCancel: () => 'Przenoszenie anulowane.',
};

export function SortableItem(props: ItemProps) {
  const { setNodeRef, listeners, transform, transition, isDragging, isSorting } = useSortable({
    id: props.id,
  });
  const { enabled, move } = useContext(ListContext);
  const state = isDragging ? ' is-placeholder' : enabled ? ' is-movable' : '';
  return (
    <li
      ref={setNodeRef}
      className={`${props.className} sortable${state}`}
      style={{
        ...props.style,
        transform: transform ? `translateY(${transform.y}px)` : undefined,
        transition: isSorting ? transition : undefined,
      }}
      {...listeners}
      onClick={editOnClick(props.onEdit)}
      onKeyDown={(e) => {
        if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
        e.preventDefault();
        move(props.id, e.key === 'ArrowUp' ? -1 : 1);
      }}
    >
      {props.children}
    </li>
  );
}
