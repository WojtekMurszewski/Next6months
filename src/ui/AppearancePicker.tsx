import { useState } from 'react';
import {
  COLORS, ICONS, appearanceOf, tint, type Appearance, type ColorKey, type IconKey, type ItemKind,
} from './appearance';
import { Icon } from './components';

/** The item's own icon, in its colour when placed inside a "tinted" element. */
export function ItemIcon(props: { item: { icon?: string; color?: string }; kind: ItemKind }) {
  const { Icon: Drawing } = ICONS[appearanceOf(props.item, props.kind).icon];
  return <Drawing className="icon item-icon" aria-hidden="true" />;
}

/** The icon on a tile in the item's colour. With onEdit it is a button that opens editing. */
export function IconTile(props: {
  item: { icon?: string; color?: string };
  kind: ItemKind;
  name: string;
  onEdit?: () => void;
}) {
  const { Icon: Drawing } = ICONS[appearanceOf(props.item, props.kind).icon];
  const drawing = <Drawing className="icon" aria-hidden="true" />;
  if (!props.onEdit) return <span className="tile">{drawing}</span>;
  return (
    <button
      type="button"
      className="tile"
      aria-label={`Edytuj: ${props.name}`}
      title="Edytuj"
      onClick={props.onEdit}
    >
      {drawing}
      <span className="tile-badge"><Icon name="edit" /></span>
    </button>
  );
}

export function AppearancePicker(props: { value: Appearance; onChange: (value: Appearance) => void }) {
  const { value, onChange } = props;
  const [open, setOpen] = useState(false);
  const { Icon: Chosen, label } = ICONS[value.icon];
  return (
    <>
      <fieldset className="field">
        <legend>Kolor</legend>
        <div className="color-picker">
          {(Object.keys(COLORS) as ColorKey[]).map((key) => (
            <button
              key={key}
              type="button"
              className="tinted"
              style={tint(key)}
              aria-label={COLORS[key].label}
              title={COLORS[key].label}
              aria-pressed={key === value.color}
              onClick={() => onChange({ ...value, color: key })}
            >
              {key === value.color && <Icon name="check" />}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="field tinted" style={tint(value.color)}>
        <legend>Ikona</legend>
        <button type="button" className="button icon-choice" aria-expanded={open} onClick={() => setOpen(!open)}>
          <Chosen className="icon item-icon" aria-hidden="true" />
          <span>{label}</span>
          <small>{open ? 'Zwiń' : 'Zmień ikonę'}</small>
        </button>
        {open && (
          <div className="icon-picker">
            {(Object.keys(ICONS) as IconKey[]).map((key) => {
              const { Icon: Drawing, label: name } = ICONS[key];
              return (
                <button
                  key={key}
                  type="button"
                  aria-label={name}
                  title={name}
                  aria-pressed={key === value.icon}
                  onClick={() => onChange({ ...value, icon: key })}
                >
                  <Drawing className="icon" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        )}
      </fieldset>
    </>
  );
}
