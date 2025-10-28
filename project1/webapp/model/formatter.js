sap.ui.define([
    "sap/ui/core/library",
    "sap/ui/core/format/DateFormat",

], function (coreLibrary, DateFormat) {
    "use strict";

    const { ValueState } = coreLibrary;

    const Formatter = {
        status: function (sStatus) {
            if (sStatus === "Success") {
                return ValueState.Success;
            } else if (sStatus === "Warning") {
                return ValueState.Warning;
            } else if (sStatus === "Error") {
                return ValueState.Error;
            } else {
                return ValueState.None;
            }
        },

        visibility: function (statoFattura) {
            if (statoFattura === "Registrata") {
                return false;
            } else {
                return true;

            }
        },

        formatDate: function (oDate, sPattern) {
            var dateFormat = DateFormat.getDateInstance({ pattern: sPattern });
            if (oDate) {

                if (typeof oDate !== 'string') {
                    return dateFormat.format(oDate);
                }
                else {
                    return dateFormat.format(new Date(oDate));
                }
            } else {
                return '';
            }
        },

        formatInvoiceStatus: function (sStatus) {
            switch (sStatus) {
                case "DONE": return "Da Registrare";
                case "PENDING": return "In Elaborazione";
                case "CONFIRMED": return "Registrata";
                default: return "Da Registrare";
            }
        },

        formatInvoiceType: function (sStatus) {
            switch (sStatus) {
                case "invoice": return "Fattura";
                default: return "N/A";
            }
        }




    };

    return Formatter;
});
