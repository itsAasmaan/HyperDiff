import "./App.css";
import appIcon from "../assets/hyperdiff-icon.svg";

function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <img className="brand-mark" src={appIcon} alt="" aria-hidden="true" />
          <span>HyperDiff</span>
        </div>
        <p className="header-caption">Text comparison workspace</p>
      </header>

      <main className="workspace">
        <section className="workspace-intro" aria-labelledby="workspace-title">
          <p className="eyebrow">Workspace</p>
          <h1 id="workspace-title">Compare text side by side</h1>
          <p className="workspace-description">
            Enter or paste text into each panel to prepare a comparison.
          </p>
        </section>

        <div className="comparison-grid">
          <section className="text-pane" aria-labelledby="left-label">
            <div className="pane-heading">
              <label id="left-label" htmlFor="left-text">
                Left text
              </label>
              <span>Pane 01</span>
            </div>
            <textarea
              id="left-text"
              name="left-text"
              placeholder="Paste or type left-side text…"
            />
          </section>

          <section className="text-pane" aria-labelledby="right-label">
            <div className="pane-heading">
              <label id="right-label" htmlFor="right-text">
                Right text
              </label>
              <span>Pane 02</span>
            </div>
            <textarea
              id="right-text"
              name="right-text"
              placeholder="Paste or type right-side text…"
            />
          </section>
        </div>
      </main>
    </div>
  );
}

export default App;
