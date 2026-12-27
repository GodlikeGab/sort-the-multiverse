import chest from '../chest.webp';

/** An open chest full of riches: what stands in the place of the cards until there are some (drawings/chest.py). */
export function Hoard() {
  return <img className="hoard" src={chest} width={680} height={652} alt="" draggable={false} />;
}
