# AccessPilot Manual E2E

1. Run 
pm install && npm run dev.
2. In Chrome, open chrome://extensions, enable Developer Mode, and load /dist.
3. Open the popup, set your OpenAI API key, and save.
4. Open src/demo/demo.html in a tab.
5. Click the mic and say "Open statements" – the Statements button should activate.
6. Say "Filter last month" – the range select should switch.
7. Say "Pay 18.32" – AccessPilot must prompt for confirmation before filling the amount.