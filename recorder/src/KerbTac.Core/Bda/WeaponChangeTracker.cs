using System;

namespace KerbTac.Core.Bda
{
    /// <summary>Tracks changes to a vessel's selected weapon after its first observation.</summary>
    public sealed class WeaponChangeTracker
    {
        private bool _initialized;
        private string _current;

        public string Current { get { return _current; } }

        public bool Observe(string weapon)
        {
            string next = string.IsNullOrWhiteSpace(weapon) ? null : weapon.Trim();
            bool changed = _initialized && !string.Equals(_current, next, StringComparison.Ordinal);
            _current = next;
            _initialized = true;
            return changed;
        }

        public void Reset()
        {
            _initialized = false;
            _current = null;
        }
    }
}
