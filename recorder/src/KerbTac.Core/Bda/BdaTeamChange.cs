using System;

namespace KerbTac.Core.Bda
{
    public static class BdaTeamChange
    {
        public static bool HasChanged(string previousSide, string previousTeam, string side, string team)
        {
            return !string.Equals(previousSide, side, StringComparison.Ordinal) ||
                (!string.IsNullOrEmpty(team) && !string.Equals(previousTeam, team, StringComparison.Ordinal));
        }
    }
}
