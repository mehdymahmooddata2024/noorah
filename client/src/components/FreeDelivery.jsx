import { useSettings } from '../context/SettingsContext';
import { money } from '../format';

// How much more to add before delivery is free. The limit comes from the admin settings.
export default function FreeDelivery({ subtotal }) {
  const { settings } = useSettings();
  const goal = Number(settings.free_delivery_over);
  if (!goal) return null;
  const left = goal - subtotal;
  return (
    <div className="free-delivery">
      <p>{left > 0 ? <>Add <strong>{money(left)}</strong> more for free delivery</> : <strong>You have free delivery</strong>}</p>
      <div className="free-track"><i style={{ width: `${Math.min(100, (subtotal / goal) * 100)}%` }} /></div>
    </div>
  );
}
