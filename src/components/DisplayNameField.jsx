export default function DisplayNameField() {
  return (
    <>
      <label htmlFor="display-name">Visningsnavn</label>
      <input id="display-name" name="displayName" autoComplete="nickname" required />
    </>
  );
}
