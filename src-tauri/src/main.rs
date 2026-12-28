// Desktop entry point; the mobile apps start from lib.rs via mobile_entry_point.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    pallanguzhi_lib::run()
}
