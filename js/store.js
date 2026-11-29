/* CampusConnect prototype: saving data in the browser.
   The prototype has no server yet, so users, listings and chats are kept in localStorage.
   If the browser blocks storage, the data is kept in memory until the page is closed. */
window.CC_STORE = (function () {
  "use strict";
  var KEY = "campusconnect-demo-v1";
  var data = null;

  function read() {
    try {
      var raw = window.localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function save() {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function seed() {
    var d = window.CC_DATA;
    var now = Date.now();
    return {
      users: d.sampleUsers.map(function (u) { return Object.assign({}, u); }),
      listings: d.sampleListings.map(function (l) {
        var copy = Object.assign({}, l, { createdAt: now - l.hoursAgo * 3600 * 1000, status: "active", photos: [], reports: [] });
        delete copy.hoursAgo;
        return copy;
      }),
      chats: [],
      currentUserId: null,
      nextId: 100
    };
  }

  function db() {
    if (!data) {
      data = read();
      if (!data) {
        data = seed();
        save();
      }
    }
    return data;
  }

  function newId(prefix) {
    var d = db();
    d.nextId += 1;
    return prefix + d.nextId;
  }

  function reset() {
    data = seed();
    save();
  }

  return { db: db, save: save, newId: newId, reset: reset };
})();
