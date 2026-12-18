/* Pure functions for the internship board: no DOM, so they are easy to test.
   In the browser they are available as window.Board; in Node tests they are require()d.
   Run the tests with:  node --test        (Node 22.13 or newer, no packages needed) */
(function (root) {
  'use strict';

  /** Lower-case and trim. null or undefined become "". */
  function normalise(text) {
    if (text === null || text === undefined) return '';
    return String(text).trim().toLowerCase();
  }

  /** True when the query is empty, or appears in the title, the domain or any skill (ignore case). */
  function matchesQuery(item, query) {
    const q = normalise(query);
    if (!q) return true;
    if (!item) return false;

    const inTitle = normalise(item.title).includes(q);
    const inDomain = normalise(item.domain).includes(q);
    const inSkills = Array.isArray(item.skills)
      ? item.skills.some((skill) => normalise(skill).includes(q))
      : false;

    return inTitle || inDomain || inSkills;
  }

  /**
   * filters = { query, domain, mode }. "all" (or a missing value) means "any".
   * Return a NEW array; never change the list you were given.
   */
  function filterInternships(list, filters = {}) {
    if (!Array.isArray(list)) return [];

    const query = filters?.query ?? '';
    const domain = normalise(filters?.domain);
    const mode = normalise(filters?.mode);

    return list.filter((item) => {
      if (!matchesQuery(item, query)) return false;

      if (domain && domain !== 'all' && normalise(item.domain) !== domain) {
        return false;
      }

      if (mode && mode !== 'all' && normalise(item.mode) !== mode) {
        return false;
      }

      return true;
    });
  }

  /** Sorted list of the different values of one key, e.g. uniqueValues(list, "domain"). */
  function uniqueValues(list, key) {
    if (!Array.isArray(list)) return [];

    const set = new Set();
    for (const item of list) {
      if (item && item[key] !== null && item[key] !== undefined && String(item[key]).trim() !== '') {
        set.add(String(item[key]).trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }

  /** "0 internships", "1 internship", "12 internships". */
  function countLabel(n) {
    const count = Number(n) || 0;
    return `${count} ${count === 1 ? 'internship' : 'internships'}`;
  }

  const api = { normalise, matchesQuery, filterInternships, uniqueValues, countLabel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Board = api;
})(this);
