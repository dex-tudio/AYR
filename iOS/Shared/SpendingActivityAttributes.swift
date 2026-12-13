import ActivityKit

struct SpendingActivityAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        let day: String
        let total: Int
        let budget: Int
        /// Identity raw value for the title; optional so an activity started by an older build still decodes.
        var identity: String? = nil
    }
}
