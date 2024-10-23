import "widgets";
import * as VTable from "@visactor/vtable";

HTMLWidgets.widget({

  name: "vtable",

  type: "output",

  factory: function(el, width, height) {

    let vtable;

    return {

      renderValue: function(x) {

        vtable = new VTable.ListTable(el, x.specs);

        // Selection events
        if (HTMLWidgets.shinyMode) {
          vtable.on(VTable.ListTable.EVENT_TYPE.CHECKBOX_STATE_CHANGE, (...args) => {
            if (args[0].field == "selection") {
              const indices = vtable.getCheckboxState("selection").reduce(
                (out, bool, index) => bool ? out.concat(index + 1) : out,
                []
              );
              Shiny.setInputValue(
                el.id + "_selection",
                indices,
                {priority: "event"}
              );
            }
          });
          vtable.on(VTable.ListTable.EVENT_TYPE.RADIO_STATE_CHANGE, (...args) => {
            console.log(vtable);
            if (args[0].field == "selection") {
              const indices = vtable.getRadioState("selection") + 1;
              Shiny.setInputValue(
                el.id + "_selection",
                indices,
                {priority: "event"}
              );
            }
          });
        }
      },

      resize: function(width, height) {

        // TODO: code to re-render the widget with a new size

      }

    };
  }
});
