import SwiftUI
import UIKit

enum AYRTheme {
    // DESIGN.md color table (light, dark).
    static let background = adaptive(light: 0xFFFFFF, dark: 0x0B0B0C)
    static let surface = adaptive(light: 0xF4F4F6, dark: 0x17171A)
    static let line = adaptive(light: 0xE2E2E6, dark: 0x2C2C30)
    static let text = adaptive(light: 0x111114, dark: 0xF2F2F2)
    static let muted = adaptive(light: 0x5C5C66, dark: 0xA3A3AA)
    static let fall = adaptive(light: 0x1F5BD8, dark: 0x4D8BFF)
    static let flat = adaptive(light: 0x6B6B73, dark: 0x9A9AA0)
    static let halt = adaptive(light: 0xD42A24, dark: 0xFF5A5A)
    static let badge = adaptive(light: 0x8A6100, dark: 0xFFC93C)
    static let onFall = adaptive(light: 0xFFFFFF, dark: 0x0B0B0C)
    static let onHalt = adaptive(light: 0xFFFFFF, dark: 0x0B0B0C)
    /// PostScript names; both files are bundled through UIAppFonts in the app and widget targets.
    static let display = "DoHyeon-Regular"
    static let number = "ShareTechMono-Regular"

    private static func adaptive(light: UInt32, dark: UInt32) -> Color {
        Color(uiColor: UIColor { traits in
            let hex = traits.userInterfaceStyle == .dark ? dark : light
            return UIColor(red: CGFloat((hex >> 16) & 255) / 255,
                           green: CGFloat((hex >> 8) & 255) / 255,
                           blue: CGFloat(hex & 255) / 255, alpha: 1)
        })
    }
}

/// Money color for a band (DESIGN.md): calm is flat, spending bands fall.
func bandColor(total: Int, budget: Int) -> Color {
    total < budget / 2 + budget % 2 ? AYRTheme.flat : AYRTheme.fall
}
