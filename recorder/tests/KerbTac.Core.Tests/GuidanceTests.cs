using KerbTac.Core;

namespace KerbTac.Core.Tests;

public sealed class GuidanceTests
{
    [Theory]
    [InlineData("None", "heat", "heat")]
    [InlineData("None", "none", "none")]
    [InlineData("None", "unrecognized", "none")]
    [InlineData("Radar", "heat", "radar")]
    [InlineData(null, "heat", "heat")]
    [InlineData(null, "none", null)]
    public void ResolvesActiveModeBeforeConfiguredFallback(string? mode, string? configured, string? expected)
    {
        Assert.Equal(expected, BdaCombatKinds.ResolveGuidance(mode, configured));
    }

    [Theory]
    [InlineData(" Radar ", "radar")]
    [InlineData("HEAT", "heat")]
    [InlineData("AntiRad", "antirad")]
    [InlineData("Laser", "laser")]
    [InlineData("Gps", "gps")]
    [InlineData("Inertial", "inertial")]
    [InlineData("None", "none")]
    [InlineData("PN", null)]
    [InlineData("AAMLead", null)]
    [InlineData("", null)]
    [InlineData(null, null)]
    public void NormalizesOnlyKnownTargetingModes(string? mode, string? expected)
    {
        Assert.Equal(expected, BdaCombatKinds.NormalizeGuidance(mode));
    }
}
