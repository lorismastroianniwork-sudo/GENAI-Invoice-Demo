sap.ui.define([
    "project1/controller/BaseController",
    "../model/formatter",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/ui/model/Sorter",
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/BusyIndicator"

], (BaseController, formatter, Filter, FilterOperator, Sorter, JSONModel,BusyIndicator) => {
    "use strict";

    return BaseController.extend("project1.controller.View2", {
        formatter: formatter,

        onInit() {
            BusyIndicator.show(0);
            this._oRouter = sap.ui.core.UIComponent.getRouterFor(this);
            this._oRouter.getRoute("view2").attachMatched(this._onRouteMatched, this);

        },

        _onRouteMatched: async function (oEvent) {
            try{
                
            this.i18n = this.getView().getModel("i18n").getResourceBundle();
            var arrayInvoices = []
 
            var sJobId = oEvent.getParameter('arguments')['?query'].ID;

            var invoice = await this.getDocumentJobs(sJobId, false);

            var oData = await this.getDocumentJobs(sJobId, true);

            this.getView().setModel(new JSONModel(), "pdfModel");
            var sourcePdf = this._generateBlobFromBase64(oData);

            var oPDFModel = this.getModel("pdfModel");
            oPDFModel.getData().Source = sourcePdf;
            oPDFModel.refresh(true);

  

          /*   var oModel = this.getView().getModel("invoice");
            var aData = oModel.getProperty("/Invoices");
            var invoice = aData.find(item => item.ID === this.ID); */
            arrayInvoices.push(invoice)
 
            // Se la fattura è trovata
            if (invoice) {
                // Creazione dinamica dell'array per HeaderFields con etichette, valori e stati
                var headerFields = Object.keys(invoice.extraction.headerFields).map(function (key) {
                    var obj = invoice.extraction.headerFields[key];
                    return {
                        Label: obj.label,           // Il nome della proprietà
                        Value: obj.value, // Il valore della proprietà
                        State: obj.confidence > 0.8 ? "Success": obj.confidence < 0.51 ? "Reject": "Critical",  // Lo stato della proprietà
                        KeyTab: "02"
                    };
                });
                this.getView().setModel(new JSONModel(invoice), "invoice_new");

                var isRegister=this.getView().getModel("invoice_new").getProperty("status");

                if (isRegister === '02'){
                    this.getView().byId("footerBar").setVisible(false);
                  //  this.getView().byId("inputDetails").setEnabled(false);
                } else {
                    this.getView().byId("footerBar").setVisible(true);
                  //  this.getView().byId("inputDetails").setEnabled(true);
                }
 
                // Impostiamo l'array HeaderFields come nuovo modello
                this.getView().setModel(new JSONModel({
                    HeaderFields: headerFields
                }), "invoiceDetails");
 
            } else {
                console.error("Fattura non trovata con ID:", this.ID);
            }
 
            var oDetailsModel = this.getView().getModel("invoiceDetails");
            if (oDetailsModel) {
                var aHeaderFields = oDetailsModel.getProperty("/HeaderFields");
                var headerFieldCount = aHeaderFields.length;
                //Imposta una nuova proprietà /headerText nel modello "invoiceDetails", contenente una stringa che mostra il numero di campi intestazione. /headerText = "Header Fields (10)"
                oDetailsModel.setProperty("/headerText", this.i18n.getText("headerFieldsText", [headerFieldCount]));
            }
 
            /*
            clona profondamente (deep copy) i dati del modello "invoiceDetails", salvandoli in this.oOriginalData.
            JSON.stringify(oDetailsModel.getData()) converte l'oggetto in una stringa JSON.
            JSON.parse(...) trasforma nuovamente la stringa in un nuovo oggetto.
            */
            this.oOriginalData = JSON.parse(JSON.stringify(oDetailsModel.getData()));

            
          /*  var base64PDF= "JVBERi0xLjMKMyAwIG9iago8PC9UeXBlIC9QYWdlCi9QYXJlbnQgMSAwIFIKL1Jlc291cmNlcyAyIDAgUgovQ29udGVudHMgNCAwIFI+PgplbmRvYmoKNCAwIG9iago8PC9GaWx0ZXIgL0ZsYXRlRGVjb2RlIC9MZW5ndGggMTk2Pj4Kc3RyZWFtCnichc9NC8IwDAbg+37Fe9TDujRt1203P6YoIii9y8ApE1ScguCvt05wIoo5JCSEh4QxDUgYi2vQd4hGEqwFEdwGuQtOkL4h0Fuut/CbTFqkKay1j+LW6IRhiHE+z5e92QS+6cLtvIHFE2ZIfoefWGMpKWSKOGGhkoYaFpcCg7osbtXxUGaQNiKOmNi06DfB+NNVKyzLbXW+1C8l+aMYRUISTJw2h3pmVNX7Ivv4REHqH59oIhErGO1nphFW36IF7/PDWmAKZW5kc3RyZWFtCmVuZG9iagoxIDAgb2JqCjw8L1R5cGUgL1BhZ2VzCi9LaWRzIFszIDAgUiBdCi9Db3VudCAxCi9NZWRpYUJveCBbMCAwIDU5NS4yOCA4NDEuODldCj4+CmVuZG9iago1IDAgb2JqCjw8L1R5cGUgL0ZvbnQKL0Jhc2VGb250IC9IZWx2ZXRpY2EtQm9sZAovU3VidHlwZSAvVHlwZTEKL0VuY29kaW5nIC9XaW5BbnNpRW5jb2RpbmcKPj4KZW5kb2JqCjYgMCBvYmoKPDwvVHlwZSAvRm9udAovQmFzZUZvbnQgL0hlbHZldGljYQovU3VidHlwZSAvVHlwZTEKL0VuY29kaW5nIC9XaW5BbnNpRW5jb2RpbmcKPj4KZW5kb2JqCjcgMCBvYmoKPDwvVHlwZSAvRm9udAovQmFzZUZvbnQgL0hlbHZldGljYS1PYmxpcXVlCi9TdWJ0eXBlIC9UeXBlMQovRW5jb2RpbmcgL1dpbkFuc2lFbmNvZGluZwo+PgplbmRvYmoKMiAwIG9iago8PAovUHJvY1NldCBbL1BERiAvVGV4dCAvSW1hZ2VCIC9JbWFnZUMgL0ltYWdlSV0KL0ZvbnQgPDwKL0YxIDUgMCBSCi9GMiA2IDAgUgovRjMgNyAwIFIKPj4KL1hPYmplY3QgPDwKPj4KPj4KZW5kb2JqCjggMCBvYmoKPDwKL1Byb2R1Y2VyIChQeUZQREYgMS43LjIgaHR0cDovL3B5ZnBkZi5nb29nbGVjb2RlLmNvbS8pCi9DcmVhdGlvbkRhdGUgKEQ6MjAyNTAyMTcxMzI1MzkpCj4+CmVuZG9iago5IDAgb2JqCjw8Ci9UeXBlIC9DYXRhbG9nCi9QYWdlcyAxIDAgUgovT3BlbkFjdGlvbiBbMyAwIFIgL0ZpdEggbnVsbF0KL1BhZ2VMYXlvdXQgL09uZUNvbHVtbgo+PgplbmRvYmoKeHJlZgowIDEwCjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDM1MyAwMDAwMCBuIAowMDAwMDAwNzQxIDAwMDAwIG4gCjAwMDAwMDAwMDkgMDAwMDAgbiAKMDAwMDAwMDA4NyAwMDAwMCBuIAowMDAwMDAwNDQwIDAwMDAwIG4gCjAwMDAwMDA1NDEgMDAwMDAgbiAKMDAwMDAwMDYzNyAwMDAwMCBuIAowMDAwMDAwODY1IDAwMDAwIG4gCjAwMDAwMDA5NzQgMDAwMDAgbiAKdHJhaWxlcgo8PAovU2l6ZSAxMAovUm9vdCA5IDAgUgovSW5mbyA4IDAgUgo+PgpzdGFydHhyZWYKMTA3NwolJUVPRgo="
           // var fullBase64 = "data:application/pdf;base64," + base64PDF;

           var byteCharacters = atob(base64PDF);
           var byteNumbers = new Array(byteCharacters.length);
           for (var i = 0; i < byteCharacters.length; i++) {
               byteNumbers[i] = byteCharacters.charCodeAt(i);
           }
       
           var byteArray = new Uint8Array(byteNumbers);
           var blob = new Blob([byteArray], { type: "application/pdf" });
           var pdfUrl = URL.createObjectURL(blob); // Crea l'URL per il PDF
       
           // Ottieni il PDFViewer e imposta la fonte
           var oPDFViewer = this.getView().byId("pdfViewerId");
          
               oPDFViewer.setSrc(pdfUrl);
               oPDFViewer.rerender(); // Forza il rendering*/
        }catch(e){

        }finally{
            BusyIndicator.hide();
        }
          
        },

        onBack: function () {
            this.getRouter().navTo("view1");
        },

        onSortAscending: function () {
            var oTable = this.byId("headerTable");
            var oBinding = oTable.getBinding("items");

            var oSorter = new sap.ui.model.Sorter("Label", false);  // Ordinamento ascendente

            oBinding.sort(oSorter);
        },

        onSortDescending: function () {
            var oTable = this.byId("headerTable");
            var oBinding = oTable.getBinding("items");

            var oSorter = new Sorter("Label", true);  // Ordinamento discendente

            oBinding.sort(oSorter);
        },

        onSave: function () {
            var oModelInvoice = this.getView().getModel("invoice"); // Modello invoice
            var oModelDetails = this.getView().getModel("invoiceDetails"); // Modello invoiceDetails

            var aData = oModelInvoice.getProperty("/Invoices"); // Ottieni tutte le fatture
            var invoiceDetailsData = oModelDetails.getProperty("/HeaderFields"); // Ottieni i dati modificati in invoiceDetails

            // Trova la fattura che corrisponde all'ID
            var invoice = aData.find(item => item.ID === this.ID);

            // Se la fattura è trovata, aggiorna i dati
            if (invoice) {
                // Per ogni campo di HeaderFields, aggiorna il valore e lo stato
                invoice.HeaderFields = invoice.HeaderFields || {}; // Inizializza HeaderFields se non esiste

                invoiceDetailsData.forEach(function (field) {
                    invoice.HeaderFields[field.Label] = [field.Value, field.State]; // [Value, State]
                });

                // Aggiorna il modello "invoice" con i dati modificati
                oModelInvoice.setProperty("/Invoices", aData);

                sap.m.MessageToast.show(this.i18n.getText("changesSavedSuccessfully"));
                this.getRouter().navTo("view1");
            }
        },

        onCancel: function () {
            var oModel = this.getView().getModel("invoiceDetails");

            oModel.setData(this.oOriginalData);
            sap.m.MessageToast.show(this.i18n.getText("changesCancelled"));
          //  this.getRouter().navTo("view1");
        },

        onValueChange: function(oEvent) {
            var oInput = oEvent.getSource();
            var oBindingContext = oInput.getBindingContext("invoiceDetails"); 
            var oModel = this.getView().getModel("invoiceDetails"); 
            var sPath = oBindingContext.getPath(); 
            var sValue = oInput.getValue();
        
            // Se la stringa è vuota, imposta lo stato del bottone bianco
            if (sValue.trim() === "") {
                oModel.setProperty(sPath + "/State", "Default");
            } else {
                // Altrimenti, imposta lo stato del bottone  verde
                oModel.setProperty(sPath + "/State", "Success");
            }
        },

        openPreview: function(oEvent) {
            var getLayout = this.byId("flexibleColumnLayout").getLayout();
            if (getLayout === "MidColumnFullScreen"){
                this.byId("flexibleColumnLayout").setLayout("TwoColumnsMidExpanded");
            } else {
                 this.byId("flexibleColumnLayout").setLayout("MidColumnFullScreen");
            }
            
        },

        onPDFLoaded: function(oEvent) {
            console.log(oEvent);
        },

        onError: function(oEvent) {
            console.log(oEvent);
        },

    });
});