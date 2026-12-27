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

/** The icon on a tile in the item's colour; a button that opens editing. */
export function IconTile(props: {
  item: { icon?: string; color?: string };
  kind: ItemKind;
  name: string;
  onEdit: () => void;
}) {
  const { Icon: Drawing } = ICONS[appearanceOf(props.item, props.kind).icon];
  return (
    <button
      type="button"
      className="tile"
      aria-label={`Edytuj: ${props.name}`}
      title="Edytuj"
      onClick={props.onEdit}
    >
      <Drawing className="icon" aria-hidden="true" />
    </button>
  );
}

/** Two buttons side by side; each opens its choices below and closes them after a pick. */
export function AppearancePicker(props: { value: Appearance; onChange: (value: Appearance) => void }) {
  const { value, onChange } = props;
  const [open, setOpen] = useState<'icon' | 'color' | null>(null);
  const { Icon: Chosen, label } = ICONS[value.icon];
  const pick = (change: Partial<Appearance>) => {
    onChange({ ...value, ...change });
    setOpen(null);
  };
  return (
    <div className="appearance tinted" style={tint(value.color)}>
      <div className="appearance-buttons">
        <button
          type="button"
          className="button"
          aria-label={`Ikona: ${label}`}
          aria-expanded={open === 'icon'}
          onClick={() => setOpen(open === 'icon' ? null : 'icon')}
        >
          <Chosen className="icon item-icon" aria-hidden="true" />
          Ikona
        </button>
        <button
          type="button"
          className="button"
          aria-label={`Kolor: ${COLORS[value.color].label}`}
          aria-expanded={open === 'color'}
          onClick={() => setOpen(open === 'color' ? null : 'color')}
        >
          <span className="swatch" />
          Kolor
        </button>
      </div>
      {open === 'icon' && (
        <div className="icon-picker" role="group" aria-label="Wybór ikony">
          {(Object.keys(ICONS) as IconKey[]).map((key) => {
            const { Icon: Drawing, label: name } = ICONS[key];
            return (
              <button
                key={key}
                type="button"
                aria-label={name}
                title={name}
                aria-pressed={key === value.icon}
                onClick={() => pick({ icon: key })}
              >
                <Drawing className="icon" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}
      {open === 'color' && (
        <div className="color-picker" role="group" aria-label="Wybór koloru">
          {(Object.keys(COLORS) as ColorKey[]).map((key) => (
            <button
              key={key}
              type="button"
              className="tinted"
              style={tint(key)}
              aria-label={COLORS[key].label}
              title={COLORS[key].label}
              aria-pressed={key === value.color}
              onClick={() => pick({ color: key })}
            >
              {key === value.color && <Icon name="check" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
