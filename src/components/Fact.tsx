import "./Fact.css";

interface Props { label: string; value: string }

/** A small label over a larger value. Fills its grid cell; the page owns the grid. */
export function Fact({ label, value }: Props) {
  return (
    <div className="fact">
      <p className="t-small">{label}</p>
      <h3 className="t-h4">{value}</h3>
    </div>
  );
}
