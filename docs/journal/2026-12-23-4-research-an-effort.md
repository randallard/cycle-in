# 2026-12-23 (4): a way in to research

Ryan asked for a design review of the research site flow, and chose to have the start in cycle-in
too. Research has lived in research-kit since 2026-12-15, and nothing in cycle-in led there.

- **Research it…** on an effort's page, and **Research an effort** on What next? once there's an
  effort ([ADR-0068](../adr/0068-an-effort-links-to-its-research.md)). It says what research is and
  what it needs, opens the walkthrough, and takes the research's address when there is one. The steps
  stay in research-kit.
- With more than one effort, What next? opens the first without research, with the others a tap away.
- **The address check was tested by breaking it.** With the rule against anything but `http(s)`
  taken out, every test still passed: the bad addresses in them had no site name, so another rule
  turned them away. `javascript://example.org/…` has one. It's in the tests now.

research-kit's side, on its `design-site-and-start` branch: the site leads with the question and the
answer or the step reached, and the walkthrough starts from the question, with keys at the first
search.
