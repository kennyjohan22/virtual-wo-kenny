"use client";

import { useEffect } from "react";

const INITIAL_VIEW = "dashboard";

export default function DigitalisShell({ initialView = INITIAL_VIEW }) {
  useEffect(() => {
    let isMounted = true;

    import("../../lib/digitalis/core.mjs").then(({ bootDigitalis }) => {
      if (isMounted) bootDigitalis(initialView);
    });

    return () => {
      isMounted = false;
    };
  }, [initialView]);

  return (
    <>
      <div className="texture"></div>
      <div id="toast" className="toast" role="status" aria-live="polite"></div>

      <main id="authScreen" className="auth-screen screen is-active">
        <section className="auth-hero">
          <div className="brand-lockup">
            <span className="brand-mark">Digitalis</span>
            <span className="brand-kicker">Virtual wedding planner</span>
          </div>
          <div className="auth-copy">
            <p className="eyebrow">Semua persiapan nikah kamu dalam satu dashboard.</p>
            <h1>Your wedding command center from checklist to wedding day.</h1>
            <p>
              Track tasks, vendors, budget, payments, guests, and reminders in one private workspace built for Indonesian weddings.
            </p>
          </div>
          <div className="photo-stack" aria-hidden="true">
            <img src="/assets/digitalis-wedding-photo.jpg" alt="" />
            <div className="floating-note top">
              <strong>15</strong>
              <span>Focused planning sections ready after setup</span>
            </div>
            <div className="floating-note bottom">
              <strong>Rp</strong>
              <span>Budget and vendor payments stay visible</span>
            </div>
          </div>
        </section>

        <section className="auth-panel" aria-label="Digitalis account access">
          <div className="auth-tabs" role="tablist" aria-label="Account mode">
            <button className="is-active" id="loginTab" type="button">Login</button>
            <button id="signupTab" type="button">Create Account</button>
          </div>
          <form id="authForm" className="form-grid">
            <label className="field signup-only">
              <span>Name</span>
              <input id="authName" type="text" autoComplete="name" placeholder="Alya Pradita" />
            </label>
            <label className="field">
              <span>Email</span>
              <input id="authEmail" type="email" autoComplete="email" placeholder="alya@email.com" required />
            </label>
            <label className="field">
              <span>Password</span>
              <input id="authPassword" type="password" autoComplete="current-password" placeholder="Minimum 6 characters" required />
            </label>
            <button className="primary-btn" id="authSubmit" type="submit">Login to Workspace</button>
            <button className="secondary-btn" id="googleLogin" type="button">Continue with Google</button>
            <div className="auth-actions">
              <button id="forgotPassword" type="button">Forgot password?</button>
              <button id="demoWorkspace" type="button">Try demo workspace</button>
            </div>
          </form>
        </section>
      </main>

      <main id="setupScreen" className="setup-screen screen">
        <section className="setup-card">
          <div>
            <p className="eyebrow">Wedding workspace setup</p>
            <h1>Tell Digitalis about your wedding.</h1>
            <p className="muted">
              This creates your section workspaces, timeline, budget baseline, vendor tracker, and master board.
            </p>
          </div>
          <form id="setupForm" className="setup-form">
            <label className="field">
              <span>Bride name</span>
              <input name="brideName" required placeholder="Alya" />
            </label>
            <label className="field">
              <span>Groom name</span>
              <input name="groomName" required placeholder="Raka" />
            </label>
            <label className="field">
              <span>Wedding date</span>
              <input name="weddingDate" type="date" required />
            </label>
            <label className="field">
              <span>Wedding city</span>
              <input name="weddingCity" required placeholder="Jakarta" />
            </label>
            <label className="field">
              <span>Wedding venue</span>
              <input name="venueName" placeholder="The Dharmawangsa" />
            </label>
            <label className="field">
              <span>Estimated guest count</span>
              <input name="estimatedGuestCount" type="number" min="1" defaultValue="400" required />
            </label>
            <label className="field">
              <span>Total wedding budget</span>
              <input name="totalBudget" type="number" min="0" step="500000" defaultValue="350000000" required />
            </label>
            <label className="field">
              <span>Planning stage</span>
              <select name="planningStage" defaultValue="Just started">
                <option>Just started</option>
                <option>Venue hunting</option>
                <option>Vendors shortlisted</option>
                <option>Vendors booked</option>
                <option>Invitations sent</option>
                <option>Final month</option>
              </select>
            </label>
            <label className="field">
              <span>Wedding theme</span>
              <input name="weddingTheme" placeholder="Modern adat garden" />
            </label>
            <label className="field">
              <span>Main color palette</span>
              <input name="colorPalette" placeholder="Ivory, sage, champagne" />
            </label>
            <label className="field">
              <span>Ceremony type</span>
              <select name="ceremonyType" defaultValue="Akad Nikah">
                <option>Akad Nikah</option>
                <option>Blessing Ceremony</option>
                <option>Tea Pai</option>
                <option>Adat Ceremony</option>
                <option>Other</option>
              </select>
            </label>
            <label className="field">
              <span>Reception type</span>
              <select name="receptionType" defaultValue="Standing reception">
                <option>Standing reception</option>
                <option>Seated dinner</option>
                <option>Intimate lunch</option>
                <option>Outdoor garden party</option>
              </select>
            </label>
            <label className="field checkbox-field">
              <input name="hasWeddingOrganizer" type="checkbox" />
              <span>We already have a wedding organizer</span>
            </label>
            <label className="field full">
              <span>Notes</span>
              <textarea name="notes" rows="4" placeholder="Family preferences, cultural events, special constraints, must-have vendors..."></textarea>
            </label>
            <label className="field full">
              <span>Drop messy wedding info here</span>
              <textarea
                name="initialCapture"
                rows="5"
                placeholder="Paste vendor notes, WhatsApp snippets, payment info, guest changes, or deadlines. Example: Seroja Decor quote 78jt, DP 20jt due next Friday. Mom added 20 guests."
              ></textarea>
            </label>
            <div className="setup-actions full">
              <button className="secondary-btn" id="backToLogin" type="button">Back</button>
              <button className="primary-btn" type="submit">Create Wedding Workspace</button>
            </div>
          </form>
        </section>
      </main>

      <main id="appScreen" className="app-screen screen">
        <aside className="sidebar">
          <div className="sidebar-brand">
            <span className="brand-mark">Digitalis</span>
            <span id="workspaceCouple">Wedding Workspace</span>
          </div>
          <nav className="nav-list" aria-label="Workspace navigation">
            <button className="nav-item is-active" data-view="dashboard" type="button">Dashboard</button>
            <button className="nav-item" data-view="assistant" type="button">Assistant Inbox</button>
            <button className="nav-item" data-view="sections" type="button">Wedding Sections</button>
            <button className="nav-item" data-view="board" type="button">Planning Board</button>
            <button className="nav-item" data-view="budget" type="button">Budget</button>
            <button className="nav-item" data-view="vendors" type="button">Vendors</button>
            <button className="nav-item" data-view="guests" type="button">Guests</button>
            <button className="nav-item" data-view="calendar" type="button">Calendar</button>
            <button className="nav-item" data-view="parent" type="button">Parent View</button>
            <button className="nav-item" data-view="whatsapp" type="button">WhatsApp</button>
          </nav>
          <div className="sidebar-footer">
            <button id="resetWorkspace" className="ghost-btn" type="button">Reset demo data</button>
            <button id="logoutButton" className="ghost-btn" type="button">Logout</button>
          </div>
        </aside>

        <section className="workspace">
          <header className="topbar">
            <div>
              <p className="eyebrow" id="viewEyebrow">Private command center</p>
              <h1 id="viewTitle">Dashboard</h1>
            </div>
            <div className="topbar-actions">
              <div className="wedding-date-pill" id="weddingDatePill">Wedding date</div>
              <button className="secondary-btn" id="quickAddCard" type="button">Add Card</button>
            </div>
          </header>
          <section id="viewRoot" className="view-root" aria-live="polite"></section>
        </section>
      </main>

      <div id="modalLayer" className="modal-layer" aria-hidden="true"></div>
      <input id="csvImportInput" type="file" accept=".csv,text/csv" hidden />
    </>
  );
}
