(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const pin = el('pin');
  const pinStatus = el('pin-status');
  const check = el('check');
  const replay = el('replay');
  const replayStatus = el('replay-status');
  const forward = el('forward');

  function announce(node, state, message) {
    node.dataset.state = state;
    node.textContent = message;
  }

  function candidate(id, label, state, detail) {
    announce(el(id + '-outcome'), state, label);
    el(id + '-detail').textContent = detail;
  }

  function clearCandidates() {
    for (const id of ['a', 'b']) candidate(id, 'Unchecked', '', 'Awaiting verification.');
  }

  // File URLs have opaque origins on some browsers. Rebuild the frozen release
  // instead of serializing the live DOM (which contains the viewer's pin).
  const source = el('edition-source').textContent;
  const prefix = new TextDecoder().decode(Uint8Array.from(atob(source), c => c.charCodeAt(0)));
  const release = prefix.replace('__SELF_' + 'SOURCE__', () => source);
  const editionUrl = URL.createObjectURL(new Blob([release], {type: 'text/html;charset=utf-8'}));
  forward.href = editionUrl;
  replay.addEventListener('click', async () => {
    replay.disabled = true;
    const hash = el('replay-hash');
    hash.hidden = true;
    try {
      const result = await window.replaySpecimen();
      if (!result.matched) {
        announce(replayStatus, 'error', 'Fingerprint mismatch. The reconstructed SVG differs from the archived print.');
        return;
      }
      el('artwork').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(result.svg);
      announce(replayStatus, 'ok', 'Exact replay. Your device reproduced all ' + result.bytes.toLocaleString('en-US') + ' SVG bytes.');
      hash.textContent = result.hash;
      hash.hidden = false;
    } catch {
      announce(replayStatus, 'error', 'Replay unavailable. Open this HTML in a browser with Web Crypto enabled.');
    } finally {
      replay.disabled = false;
    }
  });

  let attempt = 0;
  pin.addEventListener('input', () => {
    attempt++;
    check.disabled = false;
    clearCandidates();
    pin.removeAttribute('aria-invalid');
    announce(pinStatus, '', pin.value.trim() ? 'Ready to check.' : 'Awaiting the host’s fingerprint.');
  });
  pin.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !check.disabled) check.click();
  });

  check.addEventListener('click', async () => {
    const currentAttempt = ++attempt;
    clearCandidates();
    if (!/^(?:0x)?[\da-f]{64}$/i.test(pin.value.trim())) {
      pin.setAttribute('aria-invalid', 'true');
      announce(pinStatus, 'error', 'Provide the 64-character hexadecimal fingerprint you received separately.');
      pin.focus();
      return;
    }
    check.disabled = true;
    pin.removeAttribute('aria-invalid');
    announce(pinStatus, '', 'Checking the fingerprint, artwork and signatures on this device…');
    try {
      if (typeof window.strataVerify !== 'function') {
        throw Object.assign(new Error('Open the saved HTML in a modern browser or use the offline command-line reader.'), {code:'UNSUPPORTED'});
      }
      const files = JSON.parse(el('evidence').textContent);
      const result = await window.strataVerify(files, pin.value);
      if (currentAttempt !== attempt) return;
      const summary = [];
      for (const id of ['a', 'b']) {
        const verdict = result.candidates[id];
        let label = 'Rejected';
        let reason = 'The supplied signature does not authorize this revision.';
        if (verdict.accepted) {
          label = 'Authorized';
          reason = 'The registered successor signed the revision with ML-DSA-65.';
        } else if (verdict.retiredSignatureValid) {
          label = 'Retired signer';
          reason = 'Rejected. The signature is genuine, but this key’s authority ended at handoff.';
        }
        candidate(id, label, verdict.accepted ? 'ok' : 'error', reason);
        summary.push(id.toUpperCase() + ' ' + label.toLowerCase());
      }
      announce(pinStatus, 'ok', 'Checkpoint matched. Both keys signed the handoff. ' + summary.join(' · ') + '.');
    } catch (error) {
      if (currentAttempt !== attempt) return;
      if (error.code === 'PIN_MISMATCH') {
        pin.setAttribute('aria-invalid', 'true');
        announce(pinStatus, 'error', 'Fingerprint mismatch. Check this edition against the value you received separately.');
      } else if (error.code === 'UNSUPPORTED') {
        announce(pinStatus, 'error', 'Verification unavailable. Open the HTML in a current browser or use the offline command-line reader.');
      } else {
        announce(pinStatus, 'error', 'Verification stopped. ' + (error.code === 'INVALID_BUNDLE' ? error.message : 'The edition could not be read.'));
      }
    } finally {
      if (currentAttempt === attempt) check.disabled = false;
    }
  });
})();
