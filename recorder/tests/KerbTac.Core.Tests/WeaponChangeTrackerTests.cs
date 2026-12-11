using KerbTac.Core.Bda;

namespace KerbTac.Core.Tests;

public sealed class WeaponChangeTrackerTests
{
    [Theory]
    [InlineData(null)]
    [InlineData("M230")]
    public void FirstObservationAndFirstObservationAfterResetAreBaselines(string? initial)
    {
        var tracker = new WeaponChangeTracker();
        Assert.False(tracker.Observe(initial));
        Assert.False(tracker.Observe(initial));
        Assert.True(tracker.Observe("AIM-120"));
        Assert.Equal("AIM-120", tracker.Current);
        tracker.Reset();
        Assert.False(tracker.Observe(initial));
    }

    [Fact]
    public void EmptySelectionClearsOnceAndCanBeSelectedAgain()
    {
        var tracker = new WeaponChangeTracker();
        Assert.False(tracker.Observe(null));
        Assert.True(tracker.Observe("M230"));
        Assert.True(tracker.Observe(" "));
        Assert.Null(tracker.Current);
        Assert.False(tracker.Observe(""));
        Assert.True(tracker.Observe("M230"));
    }

    [Theory]
    [InlineData("neutral", null, "neutral", "Custom A", true)]
    [InlineData("neutral", "Custom A", "neutral", "Custom B", true)]
    [InlineData("neutral", "Custom B", "neutral", "Custom B", false)]
    [InlineData("neutral", null, "blue", "A", true)]
    public void TeamChangeUsesRawTeamAsWellAsSide(
        string previousSide, string? previousTeam, string side, string team, bool expected)
    {
        Assert.Equal(expected, BdaTeamChange.HasChanged(previousSide, previousTeam, side, team));
    }
}
