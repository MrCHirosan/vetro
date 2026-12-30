/* Vetro TV inventory, ES5 for older TVs. No writes or network requests. */
(function () {
    'use strict';
    var focusIds = [
        ['org.tizen.ADPlayer', 'ADPlayer · Tizen'],
        ['adplatform.ADPlayer', 'Ad Player · Werbeplattform'],
        ['empADAgent', 'empADAgent'],
        ['com.samsung.tv.coba.advertise', 'Benachrichtigung'],
        ['org.tizen.acr-service-app', 'Inhaltserkennung · ACR'],
        ['com.samsung.tizen.samsung-analytics', 'Samsung Analytics'],
        ['com.samsung.tv.canalysis-service', 'canalysis'],
        ['com.samsung.tv.farfieldvoice', 'Fernfeldsprache'],
        ['com.samsung.tv.bixbycapsuleviewer', 'Bixby-Ansicht'],
        ['com.samsung.tv.mybixby', 'Bixby-Menü'],
        ['org.tizen.voice-app', 'Sprache · App'],
        ['org.tizen.voice-app-service', 'Sprache · Dienst'],
        ['org.tizen.voice-client', 'Sprache · Client'],
        ['org.tizen.stt-client', 'Sprache zu Text'],
        ['com.samsung.tv.tvplus', 'TV Plus'],
        ['com.samsung.tv.tvPlusDeeplinker', 'TV Plus · Direktaufruf']
    ];
    var pages = [], page = 0, pos = 0, entries = [], failures = [], showing = false;
    var embedded = location.hash === '#details';
    function el(id) { return document.getElementById(id); }
    function add(parent, kind, cls, label) {
        var item = document.createElement(kind);
        if (cls) item.className = cls;
        if (label) item.textContent = label;
        parent.appendChild(item);
        return item;
    }
    function fit() {
        var scale = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
        el('stage').style.transform = 'scale(' + scale + ')';
    }
    function packageText(row) {
        if (row.conflict) return 'Zuordnung widersprüchlich';
        if (!row.packageId) return 'Paket unbekannt';
        return row.packageId + (row.members.length > 1 ? ' · ' + row.members.length + ' Apps' : '');
    }
    function choose(i) {
        entries[pos].className = 'item';
        pos = i;
        entries[pos].className = 'item focus';
        var row = pages[page].rows[pos];
        el('detail').textContent = 'App-ID   ' + row.id + (row.members.length > 1 ? '   ·   Gemeinsames Paket' : '');
    }
    function showPage() {
        var grid = el('grid'), data = pages[page];
        grid.textContent = '';
        entries = [];
        el('title').textContent = data.name;
        el('page').textContent = 'Seite ' + (page + 1) + ' von ' + pages.length;
        data.rows.forEach(function (row, index) {
            var line = add(grid, 'div', 'item');
            var name = page === 0 ? focusIds[index][1] : row.name;
            var mark = add(line, 'div', 'mark', name.slice(0, 2).toUpperCase());
            if (row.icon) {
                var image = add(mark, 'img');
                image.alt = '';
                image.onerror = function () { image.hidden = true; };
                image.src = row.icon;
            }
            var body = add(line, 'div', 'txt');
            add(body, 'div', 'name', name);
            add(body, 'div', 'pkg' + (row.conflict || row.members.length > 1 ? ' warn' : ''), packageText(row));
            add(line, 'div', row.active ? 'state active' : 'state', row.active ? 'Läuft' : row.absent ? 'Keine Daten' : 'Offen');
            entries.push(line);
        });
        pos = 0;
        choose(0);
    }
    function details() {
        var box = el('info'), row = pages[page].rows[pos];
        showing = !showing;
        box.hidden = !showing;
        if (!showing) return;
        box.textContent = '';
        function field(label, value) { add(box, 'small', '', label); add(box, 'p', '', value); }
        add(box, 'h2', '', row.name);
        field('App-ID', row.id);
        field('Paket-ID', row.packageId || packageText(row));
        var others = row.members.filter(function (id) { return id !== row.id; });
        field('Weitere sichtbare Apps im Paket', !row.packageId ? 'Unbekannt' :
            others.length ? others.slice(0, 3).join(' · ') + (others.length > 3 ? ' …' : '') : 'Keine weiteren gemeldet');
        field('Befund', row.active ? 'Tizen meldet einen laufenden App-Kontext.' : 'Der Laufzustand ist offen.');
    }
    function populate(rows, errors) {
        failures = errors;
        var index = Object.create(null);
        rows.forEach(function (row) { index[row.id] = row; });
        pages.push({name:el('title').textContent, rows:focusIds.map(function (target) {
            return index[target[0]] || {id:target[0], name:target[1], members:[], absent:true};
        })});
        function paginate(name, items) {
            for (var i = 0; i < items.length; i += 16) pages.push({name:name, rows:items.slice(i, i + 16)});
        }
        var active = rows.filter(function (r) { return r.active; });
        paginate('Laufende App-Kontexte', active);
        paginate('Gemeinsame Pakete', rows.filter(function (r) { return r.members.length > 1; }));
        paginate('Alle gemeldeten Apps', rows);
        var counts = rows.length + ' Kennungen';
        if (failures.indexOf('contexts') < 0) counts += '   ·   ' + active.length + ' laufend gemeldet';
        el('count').textContent = counts;
        var labels = {apps:'Apps', packages:'Pakete', contexts:'Laufzustand'};
        el('note').textContent = failures.length ? 'Keine Auskunft für ' + failures.map(function (k) { return labels[k]; }).join(', ') +
            '. Die Übersicht ist unvollständig.' : '„Offen“ bedeutet, dass kein laufender Kontext gemeldet wurde. Die Paketzuordnung sagt nichts über die Löschbarkeit aus.';
        showPage();
    }
    function close() {
        if (embedded) { location.replace('../index.html'); return; }
        try { window.tizen.application.getCurrentApplication().exit(); } catch (ignore) {}
    }
    function key(e) {
        var k = e.keyCode;
        if ([27,10009,13,37,38,39,40].indexOf(k) === -1) return;
        e.preventDefault();
        if (e.repeat && (k === 13 || k === 27 || k === 10009)) return;
        if (k === 27 || k === 10009) return showing ? details() : close();
        if (!entries.length) return;
        if (k === 13) return details();
        if (showing) return;
        if (k === 38 || k === 40) return choose((pos + (k === 38 ? -1 : 1) + entries.length) % entries.length);
        page = (page + (k === 37 ? -1 : 1) + pages.length) % pages.length;
        showPage();
    }
    fit();
    window.addEventListener('resize', fit);
    document.addEventListener('keydown', key);
    if (embedded) el('back').textContent = 'Zurück   Vetro';
    window.VetroCatalog.read(window.tizen, populate);
}());
