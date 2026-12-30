/* Read-only TV inventory. This view does not load the service or run platform commands.
 * Tizen 5 sometimes exposes only one side of the app-to-package relationship. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.VetroCatalog = factory();
}(this, function () {
    'use strict';
    function get(obj, name) {
        try { return obj && obj[name]; } catch (ignore) { return null; }
    }
    function text(obj, key) {
        var value = get(obj, key);
        return typeof value === 'string' ? value.trim() : '';
    }
    function list(value) { return Array.isArray(value) ? value : []; }
    function map() { return Object.create(null); }
    // Never guess a package from a prefix, a label, or a store ID. IDs are case sensitive.
    function merge(apps, packages, contexts) {
        var rows = map(), members = map(), labels = map(), icons = map();
        function ensure(id) {
            if (!rows[id]) rows[id] = {id:id, label:'', candidates:map(), active:false, icon:''};
            return rows[id];
        }
        function link(id, pkg) {
            if (!id || !pkg) return;
            ensure(id).candidates[pkg] = true;
            if (!members[pkg]) members[pkg] = map();
            members[pkg][id] = true;
        }
        list(apps).forEach(function (a) {
            var id = text(a, 'id');
            if (!id) return;
            var row = ensure(id);
            row.label = row.label || text(a, 'name');
            row.icon = row.icon || text(a, 'iconPath');
            link(id, text(a, 'packageId'));
        });
        list(packages).forEach(function (p) {
            var pkg = text(p, 'id');
            if (!pkg) return;
            labels[pkg] = text(p, 'name');
            icons[pkg] = text(p, 'iconPath');
            list(get(p, 'appIds')).forEach(function (id) {
                if (typeof id === 'string') link(id.trim(), pkg);
            });
        });
        list(contexts).forEach(function (c) {
            var id = text(c, 'appId');
            if (id) ensure(id).active = true;
        });
        return Object.keys(rows).sort().map(function (id) {
            var item = rows[id], choices = Object.keys(item.candidates);
            var pkg = choices.length === 1 ? choices[0] : '';
            return {id:id, name:item.label || (pkg && labels[pkg]) || id,
                packageId:pkg, conflict:choices.length > 1, active:item.active,
                icon:localIcon(item.icon) || localIcon(pkg && icons[pkg]),
                members:pkg ? Object.keys(members[pkg]).sort() : []};
        });
    }
    // Older systems may supply a path rather than an image URL. Reject network
    // references and parent segments. A missing image is replaced by initials.
    function localIcon(value) {
        if (!value || !/^(?:file:\/\/)?\/[A-Za-z0-9._+ -]+(?:\/[A-Za-z0-9._+ -]+)*\.(?:png|jpe?g)$/i.test(value)) return '';
        if (value.split('/').indexOf('..') >= 0) return '';
        return value[0] === '/' ? 'file://' + value : value;
    }
    function read(api, callback, timeout) {
        var pending = 3, data = {}, failures = [];
        function request(group, method, key) {
            var done = false;
            var timer = setTimeout(function () { finish(null); }, timeout || 8000);
            function finish(items) {
                if (done) return;
                done = true;
                clearTimeout(timer);
                if (!Array.isArray(items)) failures.push(key);
                data[key] = list(items);
                if (--pending === 0) callback(merge(data.apps, data.packages, data.contexts), failures);
            }
            try { api[group][method](finish, function () { finish(null); }); }
            catch (e) { finish(null); }
        }
        request('application', 'getAppsInfo', 'apps');
        request('package', 'getPackagesInfo', 'packages');
        request('application', 'getAppsContext', 'contexts');
    }
    return {merge:merge, read:read, localIcon:localIcon};
}));
