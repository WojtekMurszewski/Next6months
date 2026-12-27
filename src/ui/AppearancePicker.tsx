import { useState } from 'react';
import { ICONS, appearanceOf, tint, type Appearance, type IconKey, type ItemKind } from './appearance';
import { ColorPanel } from './ColorPanel';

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

/** Two buttons side by side: icons open below, colours in their own panel. */
export function AppearancePicker(props: { value: Appearance; onChange: (value: Appearance) => void }) {
  const { value, onChange } = props;
  const [open, setOpen] = useState<'icon' | 'color' | null>(null);
  const { Icon: Chosen, label } = ICONS[value.icon];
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
        <button type="button" className="button" aria-haspopup="dialog" onClick={() => setOpen('color')}>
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
                onClick={() => {
                  onChange({ ...value, icon: key });
                  setOpen(null);
                }}
              >
                <Drawing className="icon" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}
      {open === 'color' && (
        <ColorPanel
          value={value}
          onPick={(color) => onChange({ ...value, color })}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
